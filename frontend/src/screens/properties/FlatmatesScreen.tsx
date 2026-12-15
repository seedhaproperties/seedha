import React, { useState, useMemo, useEffect } from 'react';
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
  MessageSquare,
} from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { properties } from '../../data/properties';
import type { Property } from '../../types';
import { dsShadows } from '../../theme/designSystem';
import { api } from '../../services/api';
import { detectLiveLocation } from '../../services/locationService';
import {
  LiveLocationButton,
  LiveLocationStatusBanner,
  RadiusFilterBar,
} from '../../components/LiveLocationControl';
import { userSocket } from '../../services/socket';

type SortOption = 'relevance' | 'price_asc' | 'price_desc' | 'newest';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest First' },
];

const ROOM_TABS = ['Any room', 'Private room', 'Shared room'] as const;
type RoomTabType = typeof ROOM_TABS[number];

export interface FlatmateProperty {
  id: string;
  title: string;
  location: string;
  city: string;
  price: number;
  priceLabel: string;
  roomType: 'Private room' | 'Shared room';
  image: string;
  verified: boolean;
  baseProperty?: Property;
  distanceKm?: number;
  distanceLabel?: string;
  ownerName?: string;
  ownerPhone?: string;
}

// 3 sample properties matching the user's explicit specification and screenshot:
// Property 1: Private room in 3 BHK, Gajuwaka, Vizag, ₹15,000/month, Type: Private room, Verified
// Property 2: 3 BHK Flat, Kondapur, Hyderabad, ₹22,000/month, Type: Private room, Verified
// Property 3: 2 BHK Apartment, MVP Colony, Vizag, ₹12,000/month, Type: Shared room, Not verified
const SAMPLE_FLATMATE_PROPERTIES: FlatmateProperty[] = [
  {
    id: 'fm-prop-1',
    title: 'Private room in 3 BHK',
    location: 'Gajuwaka, Vizag',
    city: 'Vizag',
    price: 15000,
    priceLabel: '₹15,000/month',
    roomType: 'Private room',
    image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop&auto=format',
    verified: true,
  },
  {
    id: 'fm-prop-2',
    title: '3 BHK Flat',
    location: 'Kondapur, Hyderabad',
    city: 'Hyderabad',
    price: 22000,
    priceLabel: '₹22,000/month',
    roomType: 'Private room',
    image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600&h=400&fit=crop&auto=format',
    verified: true,
  },
  {
    id: 'fm-prop-3',
    title: '2 BHK Apartment',
    location: 'MVP Colony, Vizag',
    city: 'Vizag',
    price: 12000,
    priceLabel: '₹12,000/month',
    roomType: 'Shared room',
    image: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&h=400&fit=crop&auto=format',
    verified: false,
  },
];

export default function FlatmatesScreen() {
  const { pop, push, savedIds, toggleSaved, flatmatesFilters } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState<RoomTabType>('Any room');
  const [selectedSort, setSelectedSort] = useState<SortOption>('relevance');
  const [selectedLocation, setSelectedLocation] = useState<string>('All');
  const [showSortModal, setShowSortModal] = useState(false);

  // Live Backend State
  const [liveListings, setLiveListings] = useState<FlatmateProperty[]>([]);
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [selectedRadius, setSelectedRadius] = useState<number>(9999);

  // Device GPS Location detection states
  const [locationStatus, setLocationStatus] = useState<
    'idle' | 'requesting' | 'success' | 'denied' | 'error'
  >('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [detectedLocation, setDetectedLocation] = useState<string | null>(null);
  const [currentCoords, setCurrentCoords] = useState<{ latitude: number; longitude: number } | null>(
    null
  );

  // Auto-detect geolocation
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
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, []);

  // Fetch real-time Flatmate properties from backend Supabase PostgreSQL
  useEffect(() => {
    let isMounted = true;
    const fetchLiveFlatmates = async () => {
      try {
        setIsFetchingLive(true);
        const res = await api.properties.list({
          type: 'flatmate',
          userLat: currentCoords?.latitude || 17.4401,
          userLng: currentCoords?.longitude || 78.3489,
          radiusKm: selectedRadius,
          city: selectedLocation !== 'All' ? selectedLocation : undefined,
        });
        const list = Array.isArray(res) ? res : res?.data || [];
        if (isMounted && list.length > 0) {
          const mapped: FlatmateProperty[] = list.map((p: any) => ({
            id: p.id,
            title: p.title,
            location: p.location,
            city: p.city,
            price: p.price,
            priceLabel: p.priceLabel || `₹${p.price?.toLocaleString()}/month`,
            roomType: p.roomType || (p.title?.toLowerCase().includes('private') ? 'Private room' : 'Shared room'),
            image: p.image || (p.images && p.images[0]) || 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600',
            verified: !!p.verified,
            distanceKm: p.distanceKm,
            distanceLabel: p.distanceLabel,
            ownerName: p.ownerName,
            ownerPhone: p.ownerPhone,
            baseProperty: p,
          }));
          setLiveListings(mapped);
        }
      } catch (err) {
        console.warn('Live Flatmate properties fetch notice:', err);
      } finally {
        if (isMounted) setIsFetchingLive(false);
      }
    };
    fetchLiveFlatmates();

    userSocket.connect();
    const unsub = userSocket.onStatusUpdated((event) => {
      if (event.status === 'PUBLISHED' || event.status === 'REJECTED') {
        fetchLiveFlatmates();
      }
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, [currentCoords?.latitude, currentCoords?.longitude, selectedRadius, selectedLocation]);

  // Merge live backend listings with offline catalog
  const combinedListings = useMemo(() => {
    if (liveListings.length === 0) return SAMPLE_FLATMATE_PROPERTIES;
    const existingIds = new Set(liveListings.map((p) => p.id));
    const offlineUnique = SAMPLE_FLATMATE_PROPERTIES.filter((p) => !existingIds.has(p.id));
    return [...liveListings, ...offlineUnique];
  }, [liveListings]);

  // Locations for location selection interface
  const locations = useMemo(() => {
    const locSet = new Set<string>();
    combinedListings.forEach((p) => {
      if (p.city) locSet.add(p.city);
      if (p.location) {
        const parts = p.location.split(',');
        const area = parts[0]?.trim();
        if (area) locSet.add(area);
      }
    });
    return ['All', ...Array.from(locSet)];
  }, [combinedListings]);

  // Filtered and Sorted properties
  const filteredListings = useMemo(() => {
    return combinedListings.filter((item) => {
      // Room Type Tab filter
      if (selectedTab === 'Private room' && item.roomType !== 'Private room') {
        return false;
      }
      if (selectedTab === 'Shared room' && item.roomType !== 'Shared room') {
        return false;
      }

      // Location filter
      if (selectedLocation !== 'All') {
        const matchLoc =
          item.city.toLowerCase().includes(selectedLocation.toLowerCase()) ||
          item.location.toLowerCase().includes(selectedLocation.toLowerCase());
        if (!matchLoc) return false;
      }

      // Search query (filters by title, location, or city)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          item.title.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.roomType.toLowerCase().includes(q);
        if (!match) return false;
      }

      // Flatmates-specific Filters from FiltersScreen
      if (flatmatesFilters) {
        // Budget Filter
        if (flatmatesFilters.budgetMax && item.price > flatmatesFilters.budgetMax) {
          return false;
        }

        // Location Multi-Select Filter
        if (flatmatesFilters.locations && flatmatesFilters.locations.length > 0) {
          const matchCity = flatmatesFilters.locations.some(
            (loc) =>
              item.city.toLowerCase().includes(loc.toLowerCase()) ||
              item.location.toLowerCase().includes(loc.toLowerCase())
          );
          if (!matchCity) return false;
        }

        // BHK Filter
        if (flatmatesFilters.bhk && flatmatesFilters.bhk.length > 0) {
          const matchBhk = flatmatesFilters.bhk.some((b) =>
            item.title.toLowerCase().includes(b.toLowerCase())
          );
          if (!matchBhk) return false;
        }

        // Property Type Filter
        if (flatmatesFilters.propertyType && flatmatesFilters.propertyType.length > 0) {
          const matchType = flatmatesFilters.propertyType.some((t) =>
            item.title.toLowerCase().includes(t.toLowerCase())
          );
          if (!matchType) return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (selectedSort === 'price_asc') return a.price - b.price;
      if (selectedSort === 'price_desc') return b.price - a.price;
      return 0; // relevance / default
    });
  }, [selectedTab, selectedLocation, searchQuery, selectedSort, flatmatesFilters]);

  const handleCardPress = (item: FlatmateProperty) => {
    // Find matching rental or property in the same location
    const matchingProperty =
      properties.find((p) => p.listingType === 'rent' && p.location.toLowerCase().includes(item.city.toLowerCase())) ||
      properties.find((p) => p.location.toLowerCase().includes(item.city.toLowerCase())) ||
      properties.find((p) => p.id === '2') ||
      properties[0];

    const detailProp: Property = {
      ...matchingProperty,
      id: item.id,
      title: item.title,
      location: item.location,
      city: item.city,
      price: item.price,
      priceLabel: item.priceLabel,
      image: item.image,
      images: [item.image, ...(matchingProperty.images ? matchingProperty.images.slice(1) : [])],
      verified: item.verified,
      listingType: 'rent',
      propertyType: item.title.toLowerCase().includes('house') ? 'house' : 'apartment',
      bedrooms: item.title.includes('3 BHK') ? 3 : item.title.includes('2 BHK') ? 2 : 2,
      bathrooms: 2,
      area: 1200,
      floor: 'Ground',
      totalFloors: 2,
      facing: 'North-East',
      yearBuilt: 2024,
      furnishing: 'semi-furnished',
      parking: true,
      deposit: item.price * 3,
      maintenance: 1500,
      amenities: ['Parking', 'Water Supply', 'Power Backup', 'Garden', 'Security'],
      description: 'Spacious 2 BHK independent house in a peaceful residential area of Gajuwaka. Perfect for families. Close to schools, hospitals and markets.',
    };

    push({ name: 'propertyDetail', params: { property: detailProp, flow: 'flatmates' } });
  };

  // ── Handle Click on "Location" Option: In-page live device location detection ──
  const handleLocationClick = async () => {
    setLocationStatus('requesting');
    setErrorMessage('');

    const result = await detectLiveLocation();
    if (result.status === 'success') {
      setCurrentCoords(result.coords);
      setDetectedLocation(result.label);
      setSelectedLocation('All');
      setLocationStatus('success');
    } else {
      setLocationStatus(result.status);
      setErrorMessage(result.errorMessage);
    }
  };

  return (
    <View style={styles.container}>
      {/* ── 1. Page Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={pop} style={styles.backCircleBtn} activeOpacity={0.8}>
          <ChevronLeft size={20} color="#1A1C1A" strokeWidth={2.4} />
        </TouchableOpacity>

        <View style={styles.headerTitles}>
          <Text style={styles.headerTitle}>Flatmates</Text>
          <Text style={styles.headerSubtitle}>
            Find a room and the people you will live with
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => push({ name: 'filters', params: { scope: 'flatmates' } })}
          style={styles.filterCircleBtn}
          activeOpacity={0.8}
        >
          <SlidersHorizontal size={18} color="#1A1C1A" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      {/* ── 2. Search Bar ── */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Search size={18} color="#94A3B8" strokeWidth={2} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search spaces..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {/* ── 3. Room Type Filter Chips ── */}
      <View style={styles.tabsRow}>
        {ROOM_TABS.map((tab) => {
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

      {/* ── 4. Relevance Sorting & Location Button Row ── */}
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

        {/* Right: Location Option (Detects device GPS location within the same page) */}
        <LiveLocationButton
          status={locationStatus}
          detectedLabel={detectedLocation}
          onPress={handleLocationClick}
        />
      </View>

      <LiveLocationStatusBanner
        status={locationStatus}
        detectedLabel={detectedLocation}
        errorMessage={errorMessage}
        onRetry={handleLocationClick}
        onClearError={() => setErrorMessage('')}
        onClearLocation={() => {
          setDetectedLocation(null);
          setSelectedLocation('All');
          setLocationStatus('idle');
        }}
      />

      {/* ── Radius Selection Bar ── */}
      <RadiusFilterBar
        selectedRadius={selectedRadius}
        onSelectRadius={setSelectedRadius}
        isLoading={isFetchingLive}
      />

      {/* ── 5. Flatmate Property Cards Grid ── */}
      <ScrollView
        style={styles.gridScroll}
        contentContainerStyle={styles.gridScrollContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        decelerationRate="normal"
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
      >
        {filteredListings.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No flatmates found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your room type filter or search terms.
            </Text>
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => {
                setSearchQuery('');
                setSelectedTab('Any room');
                setSelectedLocation('All');
              }}
            >
              <Text style={styles.clearBtnText}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {filteredListings.map((item) => {
              const isFav = savedIds.has(item.id);
              return (
                <View key={item.id} style={styles.card}>
                  <TouchableOpacity
                    onPress={() => handleCardPress(item)}
                    activeOpacity={0.92}
                    style={{ flex: 1 }}
                  >
                    {/* Card Image Container */}
                    <View style={styles.cardImageContainer}>
                      <Image
                        source={{ uri: item.image || 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800' }}
                        style={styles.cardImage}
                        resizeMode="cover"
                      />

                      {/* Top-Left: Pink Room Type Badge */}
                      <View style={styles.roomTypeBadge}>
                        <Text style={styles.roomTypeText}>{item.roomType}</Text>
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

                      {/* Bottom-left area & Bottom-right Ready to Move chips matching Explore */}
                      <View style={{ position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '500' }}>
                            {item.baseProperty?.area ? `${item.baseProperty.area.toLocaleString()} sq.ft` : '1,200 sq.ft'}
                          </Text>
                        </View>
                        <View style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '500' }}>Ready to Move</Text>
                        </View>
                      </View>
                    </View>

                    {/* Card Content */}
                    <View style={[styles.cardContent, { paddingBottom: 6 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.cardTitle, { flex: 1 }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
                          👁 {(item as any).views ?? (item as any).viewsCount ?? 0}
                        </Text>
                      </View>

                      <View style={styles.locationRow}>
                        <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                        <Text style={styles.cardLocation} numberOfLines={1}>
                          {item.location}
                        </Text>
                      </View>

                      <View style={{ height: 1, backgroundColor: '#F1F5F9', marginVertical: 8 }} />

                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.cardPrice}>{item.priceLabel}</Text>
                        <Text style={{ fontSize: 13, fontWeight: '500', color: '#0F172A' }}>
                          Explore &rarr;
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  <View style={[styles.cardActionsRow, { marginHorizontal: 10, marginBottom: 10, marginTop: 2 }]}>
                    {item.distanceLabel ? (
                      <Text style={styles.distanceTag} numberOfLines={1}>
                        {item.distanceLabel}
                      </Text>
                    ) : (
                      <View />
                    )}
                    <TouchableOpacity
                      style={styles.chatOwnerBtn}
                      onPress={() => {
                        const baseProp: Partial<Property> = item.baseProperty || {};
                        const propForChat = {
                          id: item.id,
                          title: item.title,
                          location: item.location,
                          city: item.city,
                          price: item.price,
                          priceLabel: item.priceLabel,
                          bedrooms: baseProp.bedrooms || (item.title.includes('3 BHK') ? 3 : 2),
                          bathrooms: baseProp.bathrooms || 2,
                          area: baseProp.area || 1200,
                          ownerName: item.ownerName || baseProp.ownerName || 'Venkatesh Rao',
                          ownerPhone: item.ownerPhone || baseProp.ownerPhone || '+919876543210',
                          images: baseProp.images?.length ? baseProp.images : [item.image],
                          image: item.image,
                          ...baseProp,
                        };
                        push({
                          name: 'chat',
                          params: {
                            property: propForChat,
                            flow: 'flatmates',
                            flatmateName: propForChat.ownerName,
                          },
                        });
                      }}
                      activeOpacity={0.8}
                    >
                      <MessageSquare size={11} color="#FFFFFF" strokeWidth={2.2} />
                      <Text style={styles.chatOwnerBtnText}>Chat</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* ── Relevance Sort Modal ── */}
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
          <View style={styles.bottomSheetContent} onStartShouldSetResponder={() => true}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Sort By</Text>
            <View style={styles.optionsList}>
              {SORT_OPTIONS.map((opt) => {
                const isSelected = selectedSort === opt.value;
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
    shadowOffset: { width: 0, height: 1 },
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
    shadowOffset: { width: 0, height: 1 },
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
    shadowOffset: { width: 0, height: 1 },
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
      web: { outlineWidth: 0 } as any,
    }),
  },

  /* ── Room Type Tabs ── */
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

  /* ── Relevance & Location Controls Row ── */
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
    shadowOffset: { width: 0, height: 1 },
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

  /* ── Grid Scroll & List ── */
  gridScroll: {
    flex: 1,
  },
  gridScrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 30,
  },
  gridContainer: {
    flexDirection: 'column',
    gap: 14,
  },

  /* ── Card Styles (Matching 2-Column Reference) ── */
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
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
  roomTypeBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  roomTypeText: {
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
    shadowOffset: { width: 0, height: 1 },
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
    shadowOffset: { width: 0, height: 1 },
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
    flex: 1,
    justifyContent: 'space-between',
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
    color: '#64748B',
    flex: 1,
  },
  cardPrice: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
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

  /* ── Modal Bottom Sheet ── */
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
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 14,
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
  optionRowBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F1F5F9',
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

  /* ── GPS / Current Location Modal Styles ── */
  gpsBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  gpsModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  gpsCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  gpsContentBlock: {
    alignItems: 'center',
    paddingTop: 8,
  },
  gpsIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  gpsTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  gpsDesc: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
    paddingHorizontal: 10,
  },
  gpsCoordsText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 20,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  gpsPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 10,
  },
  gpsPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  gpsSecondaryBtn: {
    width: '100%',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsSecondaryBtnText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  distanceTag: {
    fontSize: 10,
    fontWeight: '500',
    color: '#475569',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  chatOwnerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#0F172A',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  chatOwnerBtnText: {
    fontSize: 10.5,
    fontWeight: '500',
    color: '#FFFFFF',
  },
});
