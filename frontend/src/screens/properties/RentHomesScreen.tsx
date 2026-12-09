import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  Modal,
  Animated,
} from 'react-native';
import {
  ChevronLeft,
  SlidersHorizontal,
  Search,
  ArrowUpDown,
  Check,
  Heart,
  MapPin,
  ShieldCheck,
  BedDouble,
  Bath,
  Square,
  Compass,
  AlertCircle,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { detectLiveLocation } from '../../services/locationService';
import {
  LiveLocationButton,
  LiveLocationStatusBanner,
  RadiusFilterBar,
  type LocationDetectStatus,
} from '../../components/LiveLocationControl';
import { userSocket } from '../../services/socket';
import { properties } from '../../data/properties';
import type { Property } from '../../types';
import { dsShadows } from '../../theme/designSystem';

type SortOption = 'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'distance';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'distance', label: 'Nearest First (Distance)' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest First' },
];

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

const LOCALITY_COORDS: Record<string, { lat: number; lng: number }> = {
  madhapur: { lat: 17.4483, lng: 78.3915 },
  gachibowli: { lat: 17.4401, lng: 78.3489 },
  kondapur: { lat: 17.4699, lng: 78.3578 },
  hitec: { lat: 17.4435, lng: 78.3772 },
  jubilee: { lat: 17.4319, lng: 78.4073 },
  banjara: { lat: 17.4156, lng: 78.4358 },
  financial: { lat: 17.4159, lng: 78.3427 },
  vizag: { lat: 17.6868, lng: 83.2185 },
  madhurawada: { lat: 17.8015, lng: 83.3524 },
  gajuwaka: { lat: 17.6908, lng: 83.2104 },
  mvp: { lat: 17.7412, lng: 83.3324 },
};

const CATEGORY_TABS = ['All Homes', 'Independent House', 'Apartments'] as const;
type CategoryTab = typeof CATEGORY_TABS[number];

// Rental properties prioritised to match the screenshot and prompt requirements:
// Property 1: 2 BHK Independent House, Gajuwaka, Vizag (₹15,000/month, 2 Bed, 2 Bath, 1200 sq.ft, Verified)
// Property 2: 3 BHK Flat, Kondapur, Hyderabad (₹22,000/month, 3 Bed, 2 Bath, 1650 sq.ft, Verified)
// Property 3: 2 BHK Apartment, MVP Colony, Vizag (₹12,000/month, 2 Bed, 2 Bath, 1050 sq.ft)
const TARGET_RENTAL_IDS = ['2', '4', '10'];

export default function RentHomesScreen() {
  const { pop, push, savedIds, toggleSaved, activeFilters } = useApp();
  const insets = useSafeAreaInsets();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState<CategoryTab>('All Homes');
  const [selectedSort, setSelectedSort] = useState<SortOption>('relevance');
  const [selectedRadius, setSelectedRadius] = useState<number>(9999); // Default: All City (shows all verified properties, sorted nearest first)
  const [autoExpandedNotice, setAutoExpandedNotice] = useState<string | null>(null);
  const [showSortModal, setShowSortModal] = useState(false);
  const [detectedArea, setDetectedArea] = useState<string | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationDetectStatus>('idle');
  const [locationError, setLocationError] = useState('');
  const [currentCoords, setCurrentCoords] = useState<{ latitude: number; longitude: number }>({
    latitude: 17.4401,
    longitude: 78.3489,
  });
  const [liveProperties, setLiveProperties] = useState<Property[]>([]);
  const [isFetchingLive, setIsFetchingLive] = useState(false);

  // Auto-detect user's location on screen mount
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentCoords({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => { },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 60000 }
      );
    }
  }, []);

  // Fetch real-time rent properties from backend Supabase PostgreSQL
  useEffect(() => {
    let isMounted = true;
    const fetchLiveRentals = async () => {
      try {
        setIsFetchingLive(true);
        const res = await api.properties.list({
          type: 'rent',
          userLat: currentCoords.latitude,
          userLng: currentCoords.longitude,
          radiusKm: selectedRadius,
        });
        const list = res?.properties || res?.data || (Array.isArray(res) ? res : []);
        if (isMounted) {
          setLiveProperties(list);
        }
      } catch (err) {
        console.warn('Live rent properties fetch notice:', err);
      } finally {
        if (isMounted) setIsFetchingLive(false);
      }
    };

    fetchLiveRentals();

    userSocket.connect();
    const unsub = userSocket.onStatusUpdated((event) => {
      if (event.status === 'PUBLISHED' || event.status === 'REJECTED') {
        fetchLiveRentals();
      }
    });

    const headerAnim = useRef(new Animated.Value(1)).current;
    const isHeaderCollapsedRef = useRef(false);

    const handleScroll = useCallback((event: any) => {
      const y = event.nativeEvent.contentOffset.y;
      if (y > 40 && !isHeaderCollapsedRef.current) {
        isHeaderCollapsedRef.current = true;
        Animated.timing(headerAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: false,
        }).start();
      } else if (y <= 10 && isHeaderCollapsedRef.current) {
        isHeaderCollapsedRef.current = false;
        Animated.timing(headerAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: false,
        }).start();
      }
    }, [headerAnim]);

    return () => {
      return () => {
        isMounted = false;
        unsub();
      };
    }, [currentCoords.latitude, currentCoords.longitude, selectedRadius]);

  const getPropertyCoords = (p: Property) => {
    if ((p as any).latitude && (p as any).longitude) {
      return { lat: (p as any).latitude, lng: (p as any).longitude };
    }
    const locLower = ((p.location || '') + ' ' + (p.city || '')).toLowerCase();
    for (const [key, coords] of Object.entries(LOCALITY_COORDS)) {
      if (locLower.includes(key)) return coords;
    }
    return { lat: 17.4483, lng: 78.3915 };
  };

  // Available Rent Properties: Uses live Supabase backend data with instant fallback
  const rentProperties = useMemo(() => {
    const source = liveProperties.length > 0 ? liveProperties : properties;
    const targetProps: Property[] = [];
    TARGET_RENTAL_IDS.forEach((id) => {
      const found = source.find((p) => p.id === id);
      if (found) targetProps.push(found);
    });

    const otherRent = source.filter(
      (p) => p.listingType === 'rent' && !TARGET_RENTAL_IDS.includes(p.id)
    );

    return [...targetProps, ...otherRent];
  }, [liveProperties]);

  // Filtered and sorted properties with distance and radius auto-expansion
  const filteredProperties = useMemo(() => {
    const userLat = currentCoords.latitude;
    const userLng = currentCoords.longitude;

    const withDistance = rentProperties.map((p) => {
      const pCoords = getPropertyCoords(p);
      const dist = calculateDistanceKm(userLat, userLng, pCoords.lat, pCoords.lng);
      return {
        ...p,
        distanceKm: dist,
      };
    });

    const matched = withDistance.filter((p) => {
      // Category Filter
      if (selectedTab === 'Independent House') {
        if (p.propertyType !== 'house') return false;
      } else if (selectedTab === 'Apartments') {
        if (p.propertyType !== 'apartment') return false;
      }

      // Search Query (Filters by title, location, or city)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          p.title.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.city?.toLowerCase().includes(q);
        if (!match) return false;
      }

      // Global Filters (if applied)
      if (activeFilters) {
        if (activeFilters.locations && activeFilters.locations.length > 0) {
          const matchesCity = activeFilters.locations.some(
            (loc) =>
              p.city?.toLowerCase().includes(loc.toLowerCase()) ||
              p.location?.toLowerCase().includes(loc.toLowerCase())
          );
          if (!matchesCity) return false;
        }

        if (activeFilters.bhk && activeFilters.bhk.length > 0) {
          const matchesBhk = activeFilters.bhk.some((b) =>
            b.startsWith(`${p.bedrooms}`)
          );
          if (!matchesBhk) return false;
        }

        if (activeFilters.furnishing && activeFilters.furnishing.length > 0) {
          const matchesFurnish = activeFilters.furnishing.some(
            (f) =>
              f.toLowerCase().replace('-', ' ') ===
              p.furnishing?.toLowerCase().replace('-', ' ')
          );
          if (!matchesFurnish) return false;
        }
      }

      return true;
    });

    // Radius Filter & 30km -> 60km -> 100km auto-expansion
    let radiusResults = matched;
    let noticeText: string | null = null;

    if (selectedRadius < 9999) {
      const withinRadius = matched.filter((p) => p.distanceKm <= selectedRadius);
      if (withinRadius.length === 0) {
        radiusResults = matched;
        noticeText = `No rental properties found within ${selectedRadius} km. Showing all available verified rentals.`;
      } else if (withinRadius.length < matched.length) {
        const outside = matched.filter((p) => p.distanceKm > selectedRadius);
        radiusResults = [...withinRadius, ...outside];
        noticeText = `Showing ${withinRadius.length} nearby rentals within ${selectedRadius} km, plus all verified rentals below.`;
      } else {
        radiusResults = withinRadius;
      }
    }

    setAutoExpandedNotice(noticeText);

    return radiusResults.sort((a, b) => {
      if (selectedSort === 'distance') return a.distanceKm - b.distanceKm;
      if (selectedSort === 'price_asc') return a.price - b.price;
      if (selectedSort === 'price_desc') return b.price - a.price;
      if (selectedSort === 'newest') {
        return (b.yearBuilt || 2024) - (a.yearBuilt || 2024);
        const headerAnim = useRef(new Animated.Value(1)).current;
        const isHeaderCollapsedRef = useRef(false);

        const handleScroll = useCallback((event: any) => {
          const y = event.nativeEvent.contentOffset.y;
          if (y > 40 && !isHeaderCollapsedRef.current) {
            isHeaderCollapsedRef.current = true;
            Animated.timing(headerAnim, {
              toValue: 0,
              duration: 220,
              useNativeDriver: false,
            }).start();
          } else if (y <= 10 && isHeaderCollapsedRef.current) {
            isHeaderCollapsedRef.current = false;
            Animated.timing(headerAnim, {
              toValue: 1,
              duration: 220,
              useNativeDriver: false,
            }).start();
          }
        }, [headerAnim]);

        return (b.yearBuilt || 2024) - (a.yearBuilt || 2024);
      }
      return 0;
    });
  }, [
    rentProperties,
    selectedTab,
    searchQuery,
    selectedSort,
    activeFilters,
    selectedRadius,
    currentCoords,
  ]);

  const handleCardPress = (property: Property) => {
    push({ name: 'propertyDetail', params: { property, flow: 'rent' } });
  };

  const handleLocationDetect = async () => {
    setLocationStatus('requesting');
    setLocationError('');

    const result = await detectLiveLocation();
    if (result.status === 'success') {
      setCurrentCoords(result.coords);
      setDetectedArea(result.label);
      setSelectedSort('distance');
      setLocationStatus('success');
    } else {
      setLocationStatus(result.status);
      setLocationError(result.errorMessage);
    }
  };

  const headerAnim = useRef(new Animated.Value(1)).current;
  const isHeaderCollapsedRef = useRef(false);

  const handleScroll = useCallback((event: any) => {
    if (Platform.OS !== 'web') return;
    const y = event.nativeEvent.contentOffset.y;
    if (y > 40 && !isHeaderCollapsedRef.current) {
      isHeaderCollapsedRef.current = true;
      Animated.timing(headerAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: false,
      }).start();
    } else if (y <= 10 && isHeaderCollapsedRef.current) {
      isHeaderCollapsedRef.current = false;
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: false,
      }).start();
    }
  }, [headerAnim]);

  return (
    <View style={styles.container}>
      {/* ── 1. Header Bar ── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={pop}
          style={styles.backCircleBtn}
          activeOpacity={0.8}
        >
          <ChevronLeft size={20} color="#1A1C1A" strokeWidth={2.4} />
        </TouchableOpacity>

        <View style={styles.headerTitles}>
          <Text style={styles.headerTitle}>Rent Homes</Text>
          <Text style={styles.headerSubtitle}>
            {filteredProperties.length} properties found
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => push({ name: 'filters' })}
          style={styles.filterCircleBtn}
          activeOpacity={0.8}
        >
          <SlidersHorizontal size={18} color="#1A1C1A" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      {/* ── Collapsible Search, Tabs, Location & Radius Filters ── */}
      <Animated.View
        style={{
          maxHeight: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 260] }),
          opacity: headerAnim,
          overflow: 'hidden',
        }}
      >
        {/* ── 2. Search Bar ── */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Search size={18} color="#94A3B8" strokeWidth={2} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search homes..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
          </View>
        </View>

        {/* ── 3. Category Filter Chips ── */}
        <View style={styles.tabsRow}>
          {CATEGORY_TABS.map((tab) => {
            const isActive = selectedTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setSelectedTab(tab)}
                style={[
                  styles.tabPill,
                  isActive ? styles.tabPillActive : styles.tabPillInactive,
                ]}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    isActive ? styles.tabTextActive : styles.tabTextInactive,
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {/* ── 3. Category Filter Chips ── */}
        <View style={styles.tabsRow}>
          {CATEGORY_TABS.map((tab) => {
            const isActive = selectedTab === tab;
            const headerAnim = useRef(new Animated.Value(1)).current;
            const isHeaderCollapsedRef = useRef(false);

            const handleScroll = useCallback((event: any) => {
              const y = event.nativeEvent.contentOffset.y;
              if (y > 40 && !isHeaderCollapsedRef.current) {
                isHeaderCollapsedRef.current = true;
                Animated.timing(headerAnim, {
                  toValue: 0,
                  duration: 220,
                  useNativeDriver: false,
                }).start();
              } else if (y <= 10 && isHeaderCollapsedRef.current) {
                isHeaderCollapsedRef.current = false;
                Animated.timing(headerAnim, {
                  toValue: 1,
                  duration: 220,
                  useNativeDriver: false,
                }).start();
              }
            }, [headerAnim]);

            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setSelectedTab(tab)}
                style={[
                  styles.tabPill,
                  isActive ? styles.tabPillActive : styles.tabPillInactive,
                ]}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    isActive ? styles.tabTextActive : styles.tabTextInactive,
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── 4. Sorting & View Mode Toolbar ── */}
        <View style={styles.controlsRow}>
          {/* Left: Relevance Button */}
          <TouchableOpacity
            style={styles.relevanceBtn}
            onPress={() => setShowSortModal(true)}
            activeOpacity={0.8}
          >
            <ArrowUpDown size={13} color="#64748B" strokeWidth={2.2} />
            <Text style={styles.relevanceText} numberOfLines={1}>
              {SORT_OPTIONS.find((s) => s.value === selectedSort)?.label || 'Relevance'}
            </Text>
          </TouchableOpacity>

          {/* Right: Location Option matching Buy Properties */}
          <LiveLocationButton
            status={locationStatus}
            detectedLabel={detectedArea}
            onPress={handleLocationDetect}
          />
        </View>

        <LiveLocationStatusBanner
          status={locationStatus}
          detectedLabel={detectedArea}
          errorMessage={locationError}
          onRetry={handleLocationDetect}
          onClearError={() => setLocationError('')}
          onClearLocation={() => {
            setDetectedArea(null);
            setLocationStatus('idle');
          }}
        />

        {/* ── Radius Filter Row ── */}
        <RadiusFilterBar
          selectedRadius={selectedRadius}
          onSelectRadius={setSelectedRadius}
        />
      </Animated.View>

      {/* Auto-expansion banner */}
      {autoExpandedNotice && (
        <View style={styles.autoExpandBanner}>
          <AlertCircle size={14} color="#0F172A" />
          <Text style={styles.autoExpandText}>{autoExpandedNotice}</Text>
        </View>
      )}

      {/* ── 5. Property Grid Presentation ── */}
      <ScrollView
        style={styles.gridScroll}
        contentContainerStyle={styles.gridScrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {filteredProperties.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No rental homes found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search query or switching category filters.
            </Text>
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => {
                setSearchQuery('');
                setSelectedTab('All Homes');
              }}
            >
              <Text style={styles.clearBtnText}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {filteredProperties.map((item) => {
              const isFav = savedIds.has(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.card}
                  onPress={() => handleCardPress(item)}
                  activeOpacity={0.92}
                >
                  {/* Card Image Container */}
                  <View style={styles.cardImageContainer}>
                    <Image
                      source={{ uri: item.image }}
                      style={styles.cardImage}
                      resizeMode="cover"
                    />
                    {filteredProperties.length === 0 ? (
                      <View style={styles.emptyContainer}>
                        <Text style={styles.emptyTitle}>No rental homes found</Text>
                        <Text style={styles.emptySubtitle}>
                          Try adjusting your search query or switching category filters.
                        </Text>
                        <TouchableOpacity
                          style={styles.clearBtn}
                          onPress={() => {
                            setSearchQuery('');
                            setSelectedTab('All Homes');
                          }}
                        >
                          <Text style={styles.clearBtnText}>Reset Filters</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={styles.gridContainer}>
                        {filteredProperties.map((item) => {
                          const isFav = savedIds.has(item.id);
                          const headerAnim = useRef(new Animated.Value(1)).current;
                          const isHeaderCollapsedRef = useRef(false);

                          const handleScroll = useCallback((event: any) => {
                            const y = event.nativeEvent.contentOffset.y;
                            if (y > 40 && !isHeaderCollapsedRef.current) {
                              isHeaderCollapsedRef.current = true;
                              Animated.timing(headerAnim, {
                                toValue: 0,
                                duration: 220,
                                useNativeDriver: false,
                              }).start();
                            } else if (y <= 10 && isHeaderCollapsedRef.current) {
                              isHeaderCollapsedRef.current = false;
                              Animated.timing(headerAnim, {
                                toValue: 1,
                                duration: 220,
                                useNativeDriver: false,
                              }).start();
                            }
                          }, [headerAnim]);

                          return (
                            <TouchableOpacity
                              key={item.id}
                              style={styles.card}
                              onPress={() => handleCardPress(item)}
                              activeOpacity={0.92}
                            >
                              {/* Card Image Container */}
                              <View style={styles.cardImageContainer}>
                                <Image
                                  source={{ uri: item.image }}
                                  style={styles.cardImage}
                                  resizeMode="cover"
                                />

                                {/* Top-Left: Purple 'For Rent' Badge */}
                                <View style={styles.forRentBadge}>
                                  <Text style={styles.forRentText}>For Rent</Text>
                                </View>

                                {/* Top-Right: Circular Favourite Heart Button */}
                                <TouchableOpacity
                                  style={styles.heartCircle}
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    toggleSaved(item.id);
                                  }}
                                  activeOpacity={0.8}
                                >
                                  <Heart
                                    size={15}
                                    color={isFav ? '#EF4444' : '#64748B'}
                                    fill={isFav ? '#EF4444' : 'transparent'}
                                    strokeWidth={2.2}
                                  />
                                </TouchableOpacity>

                                {/* Bottom-Right: Verified Badge (if verified) */}
                                {item.verified && (
                                  <View style={styles.verifiedBadge}>
                                    <ShieldCheck size={11} color="#059669" strokeWidth={2.4} />
                                    <Text style={styles.verifiedText}>Verified</Text>
                                  </View>
                                )}
                              </View>

                              {/* Card Content */}
                              <View style={styles.cardContent}>
                                <Text style={styles.cardTitle} numberOfLines={1}>
                                  {item.title}
                                </Text>

                                <View style={styles.locationRow}>
                                  <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                                  <Text style={styles.cardLocation} numberOfLines={1}>
                                    {item.location}
                                  </Text>
                                </View>

                                {(item as any).distanceKm !== undefined && (
                                  <View style={styles.cardDistanceRow}>
                                    <Compass size={10} color="#64748B" />
                                    <Text style={styles.cardDistanceText}>
                                      {(item as any).distanceKm} km away
                                    </Text>
                                  </View>
                                )}

                                <Text style={styles.cardPrice}>
                                  {item.priceLabel || `₹${item.price.toLocaleString('en-IN')}/month`}
                                </Text>

                                {/* Specifications Row: Beds, Baths, Area */}
                                <View style={styles.specsRow}>
                                  {item.bedrooms > 0 && (
                                    <View style={styles.specItem}>
                                      <BedDouble size={11} color="#94A3B8" strokeWidth={1.8} />
                                      <Text style={styles.specText}>{item.bedrooms} Bed</Text>
                                    </View>
                                  )}
                                  <View style={styles.specItem}>
                                    <Bath size={11} color="#94A3B8" strokeWidth={1.8} />
                                    <Text style={styles.specText}>{item.bathrooms} Bath</Text>
                                  </View>
                                  {item.area > 0 && (
                                    <View style={styles.specItem}>
                                      <Square size={10} color="#94A3B8" strokeWidth={1.8} />
                                      <Text style={styles.specText}>{item.area} sq.ft</Text>
                                    </View>
                                  )}
                                </View>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    )}
                  </ScrollView>

                  {/* ── 6. Sorting Bottom Sheet (Matching Screenshot) ── */}
                  <Modal
                    visible={showSortModal}
                    transparent
                    statusBarTranslucent
                    navigationBarTranslucent
                    animationType="slide"
                    onRequestClose={() => setShowSortModal(false)}
                  >
                    <TouchableOpacity
                      style={styles.modalBackdrop}
                      activeOpacity={1}
                      onPress={() => setShowSortModal(false)}
                    >
                      <View
                        style={[
                          styles.bottomSheetContent,
                          { paddingBottom: Math.max(insets.bottom, 28) },
                        ]}
                        onStartShouldSetResponder={() => true}
                      >
                        {/* Sheet Handle */}
                        <View style={styles.sheetHandle} />

                        {/* Title */}
                        <Text style={styles.sheetTitle}>Sort By</Text>

                        {/* Options List */}
                        <View style={styles.optionsList}>
                          {SORT_OPTIONS.map((opt) => {
                            const isSelected = selectedSort === opt.value;
                            return (
                const headerAnim = useRef(new Animated.Value(1)).current;
                            const isHeaderCollapsedRef = useRef(false);

                            const handleScroll = useCallback((event: any) => {
                              const y = event.nativeEvent.contentOffset.y;
                              if (y > 40 && !isHeaderCollapsedRef.current) {
                                isHeaderCollapsedRef.current = true;
                                Animated.timing(headerAnim, {
                                  toValue: 0,
                                  duration: 220,
                                  useNativeDriver: false,
                                }).start();
                              } else if (y <= 10 && isHeaderCollapsedRef.current) {
                                isHeaderCollapsedRef.current = false;
                                Animated.timing(headerAnim, {
                                  toValue: 1,
                                  duration: 220,
                                  useNativeDriver: false,
                                }).start();
                              }
                            }, [headerAnim]);

                            return (
                              <TouchableOpacity
                                key={opt.value}
                                style={styles.optionRow}
                                activeOpacity={0.7}
                                onPress={() => {
                                  setSelectedSort(opt.value);
                                  setShowSortModal(false);
                                }}
                              >
                                <Text
                                  style={[
                                    styles.optionText,
                                    isSelected ? styles.optionTextActive : styles.optionTextInactive,
                                  ]}
                                >
                                  {opt.label}
                                </Text>

                                {isSelected && (
                                  <View style={styles.checkCircle}>
                                    <Check size={12} color="#FFFFFF" strokeWidth={3} />
                                  </View>
                                )}
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    </TouchableOpacity>
                  </Modal>
                </View>
              );
            }

const styles = StyleSheet.create({
              container: {
              flex: 1,
            backgroundColor: '#ECEEF5',
  },

            /* ── Header ── */
            header: {
              flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 10,
            backgroundColor: '#ECEEF5',
  },
            backCircleBtn: {
              width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: '#E5E7EB',
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1 },
            shadowOpacity: 0.04,
            shadowRadius: 3,
            elevation: 2,
  },
            headerTitles: {
              flex: 1,
            marginLeft: 14,
  },
            headerTitle: {
              fontSize: 18,
            fontWeight: '500',
            color: '#111827',
            letterSpacing: -0.2,
  },
            headerSubtitle: {
              fontSize: 12,
            color: '#6B7280',
            marginTop: 1,
            fontWeight: '400',
  },
            filterCircleBtn: {
              width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: '#E5E7EB',
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1 },
            shadowOpacity: 0.04,
            shadowRadius: 3,
            elevation: 2,
  },

            /* ── Search Bar ── */
            searchContainer: {
              paddingHorizontal: 16,
            marginTop: 6,
            marginBottom: 12,
  },
            searchBar: {
              flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            borderRadius: 14,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            height: 48,
            paddingHorizontal: 14,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1 },
            shadowOpacity: 0.04,
            shadowRadius: 3,
            elevation: 1,
  },
            searchIcon: {
              marginRight: 8,
  },
            searchInput: {
              flex: 1,
            fontSize: 14,
            color: '#111827',
            paddingVertical: 0,
            ...Platform.select({
              web: {outlineWidth: 0 } as any,
    }),
  },

            /* ── Category Filter Tabs ── */
            tabsRow: {
              flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            gap: 8,
            marginBottom: 14,
  },
            tabPill: {
              paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            justifyContent: 'center',
            alignItems: 'center',
  },
            tabPillActive: {
              backgroundColor: '#000000',
            borderColor: '#000000',
  },
            tabPillInactive: {
              backgroundColor: '#FFFFFF',
            borderColor: '#E5E7EB',
  },
            tabText: {
              fontSize: 13,
            fontWeight: '500',
  },
            tabTextActive: {
              color: '#FFFFFF',
            fontWeight: '500',
  },
            tabTextInactive: {
              color: '#6B7280',
  },

            /* ── Controls Row (Relevance + View Mode Icons) ── */
            controlsRow: {
              flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            marginBottom: 14,
            gap: 10,
  },
            relevanceBtn: {
              flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            gap: 6,
            flexShrink: 1,
            minWidth: 0,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1 },
            shadowOpacity: 0.04,
            shadowRadius: 2,
            elevation: 1,
  },
            relevanceText: {
              fontSize: 13,
            color: '#6B7280',
            fontWeight: '500',
            flexShrink: 1,
  },

            autoExpandBanner: {
              marginHorizontal: 16,
            marginBottom: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: '#F1F5F9',
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: '#E5E7EB',
  },
            autoExpandText: {
              flex: 1,
            fontSize: 11,
            color: '#475569',
            fontWeight: '500',
  },
            cardDistanceRow: {
              flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            marginTop: 2,
            marginBottom: 4,
  },
            cardDistanceText: {
              fontSize: 10.5,
            fontWeight: '500',
            color: '#6B7280',
  },

            /* ── Grid Scroll & List ── */
            gridScroll: {
              flex: 1,
  },
            gridScrollContent: {
              paddingHorizontal: 16,
            paddingBottom: 30,
  },
            gridContainer: {
              flexDirection: 'column',
            gap: 14,
  },

            /* ── Card Styles ── */
            card: {
              width: '100%',
            backgroundColor: '#FFFFFF',
            borderRadius: 18,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: '#E5E7EB',
            shadowColor: '#000000',
            shadowOffset: {width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 4,
            elevation: 2,
            marginBottom: 4,
  },
            cardImageContainer: {
              width: '100%',
            height: 185,
            position: 'relative',
            backgroundColor: '#F1F5F9',
  },
            cardImage: {
              width: '100%',
            height: '100%',
  },
            forRentBadge: {
              position: 'absolute',
            top: 8,
            left: 8,
            backgroundColor: 'rgba(51, 65, 85, 0.90)',
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 8,
  },
            forRentText: {
              color: '#FFFFFF',
            fontSize: 9.5,
            fontWeight: '500',
            letterSpacing: 0.2,
  },
            heartCircle: {
              position: 'absolute',
            top: 8,
            right: 8,
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1 },
            shadowOpacity: 0.12,
            shadowRadius: 2,
            elevation: 2,
  },
            verifiedBadge: {
              position: 'absolute',
            bottom: 6,
            right: 8,
            backgroundColor: '#FFFFFF',
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 6,
            paddingVertical: 2.5,
            borderRadius: 6,
            gap: 3,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 1 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
            elevation: 2,
  },
            verifiedText: {
              fontSize: 9.5,
            fontWeight: '500',
            color: '#0F172A',
  },

            /* Card Content */
            cardContent: {
              paddingHorizontal: 10,
            paddingTop: 10,
            paddingBottom: 12,
  },
            cardTitle: {
              fontSize: 13,
            fontWeight: '500',
            color: '#111827',
            marginBottom: 4,
  },
            locationRow: {
              flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            marginBottom: 6,
  },
            cardLocation: {
              fontSize: 11,
            color: '#6B7280',
            flex: 1,
  },
            cardPrice: {
              fontSize: 13,
            fontWeight: '500',
            color: '#111827',
            marginBottom: 6,
  },
            specsRow: {
              flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingTop: 2,
  },
            specItem: {
              flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
  },
            specText: {
              fontSize: 10,
            color: '#64748B',
            fontWeight: '500',
  },

            /* Empty State */
            emptyContainer: {
              alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 60,
            paddingHorizontal: 20,
  },
            emptyTitle: {
              fontSize: 16,
            fontWeight: '500',
            color: '#1E293B',
            marginBottom: 6,
  },
            emptySubtitle: {
              fontSize: 13,
            color: '#64748B',
            textAlign: 'center',
            lineHeight: 18,
            marginBottom: 16,
  },
            clearBtn: {
              backgroundColor: '#0F172A',
            paddingHorizontal: 18,
            paddingVertical: 9,
            borderRadius: 10,
  },
            clearBtnText: {
              color: '#FFFFFF',
            fontSize: 13,
            fontWeight: '500',
  },

            /* ── Sorting Bottom Sheet ── */
            modalBackdrop: {
              flex: 1,
            justifyContent: 'flex-end',
            ...dsShadows.modalBackdrop,
  },
            bottomSheetContent: {
              backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: Platform.OS === 'ios' ? 44 : 28,
            ...dsShadows.bottomSheet,
  },
            sheetHandle: {
              width: 44,
            height: 4,
            borderRadius: 2,
            backgroundColor: '#E2E8F0',
            alignSelf: 'center',
            marginBottom: 16,
  },
            sheetTitle: {
              fontSize: 17,
            fontWeight: '500',
            color: '#0F172A',
            marginBottom: 8,
            letterSpacing: -0.2,
  },
            optionsList: {
              paddingTop: 4,
  },
            optionRow: {
              flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 14,
  },
            optionText: {
              fontSize: 15,
            letterSpacing: -0.1,
  },
            optionTextActive: {
              fontWeight: '500',
            color: '#0F172A',
  },
            optionTextInactive: {
              fontWeight: '400',
            color: '#475569',
  },
            checkCircle: {
              width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: '#000000',
            alignItems: 'center',
            justifyContent: 'center',
  },
});
