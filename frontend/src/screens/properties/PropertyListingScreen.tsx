import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Modal, StyleSheet, Platform } from 'react-native';
import { SlidersHorizontal, ArrowUpDown, Search, Check } from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { properties } from '../../data/properties';
import { api } from '../../services/api';
import { detectLiveLocation } from '../../services/locationService';
import {
  LiveLocationButton,
  LiveLocationStatusBanner,
  type LocationDetectStatus,
} from '../../components/LiveLocationControl';
import PropertyCard from '../../components/PropertyCard';
import TopBar from '../../components/TopBar';
import EmptyState from '../../components/EmptyState';
import type { ListingType, Property } from '../../types';
import colors from '../../theme/colors';
import { dsShadows } from '../../theme/designSystem';

type SortBy = 'relevance' | 'price_asc' | 'price_desc' | 'newest';

const sortOptions: { value: SortBy; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest First' },
];

export default function PropertyListingScreen() {
  const { currentScreen, push, activeFilters } = useApp();
  const params = (currentScreen?.params ?? {}) as { type?: ListingType; title?: string; location?: string };
  const type = params.type;
  const title = typeof params.title === 'string' ? params.title : 'Property Listings';
  const location = typeof params.location === 'string' ? params.location : '';
  const [sortBy, setSortBy] = useState<SortBy>('relevance');
  const [showSort, setShowSort] = useState(false);
  const [searchQuery, setSearchQuery] = useState(location || '');
  const [liveProperties, setLiveProperties] = useState<Property[]>([]);
  const [locationStatus, setLocationStatus] = useState<LocationDetectStatus>('idle');
  const [detectedLocation, setDetectedLocation] = useState<string | null>(null);
  const [locationError, setLocationError] = useState('');

  const handleLocationClick = async () => {
    setLocationStatus('requesting');
    setLocationError('');
    const result = await detectLiveLocation();
    if (result.status === 'success') {
      setDetectedLocation(result.label);
      setLocationStatus('success');
    } else {
      setLocationStatus(result.status);
      setLocationError(result.errorMessage);
    }
  };

  useEffect(() => {
    let isMounted = true;
    api.properties
      .list(type ? { type } : undefined)
      .then((res) => {
        const list = res?.properties || (Array.isArray(res) ? res : []);
        if (Array.isArray(list) && isMounted) {
          const mapped: Property[] = list.map((p: any) => ({
            id: p.id,
            title: p.title,
            location: p.location,
            city: p.city || 'Hyderabad',
            price: p.price,
            priceLabel: p.priceLabel || `₹${Number(p.price).toLocaleString('en-IN')}`,
            listingType: (p.listingType || 'buy').toLowerCase() as any,
            propertyType: (p.propertyType || 'apartment').toLowerCase() as any,
            bedrooms: p.bedrooms || 2,
            bathrooms: p.bathrooms || 2,
            area: p.area || 1200,
            image: p.images?.[0] || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',
            images: p.images || [],
            verified: !!p.verified,
            amenities: p.amenities || ['Power Backup', 'Lift', 'Security'],
            description: p.description || '',
            ownerName: p.ownerName || 'Verified Owner',
            ownerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
            ownerType: 'owner',
            furnishing: (p.furnishing || 'semi-furnished').toLowerCase() as any,
            parking: !!p.parking,
            yearBuilt: 2024,
          }));
          setLiveProperties(mapped);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [type]);

  const safeProperties = [
    ...liveProperties,
    ...(Array.isArray(properties)
      ? properties.filter((p): p is Property => Boolean(p && p.id && p.title && !liveProperties.some((lp) => lp.id === p.id)))
      : []),
  ];

  const filtered = safeProperties
    .filter(p => !type || p.listingType === type)
    .filter(p => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase().trim();
      const pTitle = (p.title || '').toLowerCase();
      const pLoc = (p.location || '').toLowerCase();
      const pCity = (p.city || '').toLowerCase();
      return pTitle.includes(q) || pLoc.includes(q) || pCity.includes(q);
    })
    .filter(p => {
      if (activeFilters?.verifiedOnly && !p.verified) return false;
      if (activeFilters?.bhk && activeFilters.bhk.length > 0) {
        const matchesBhk = activeFilters.bhk.some(b => b.startsWith(`${p.bedrooms || 0}`));
        if (!matchesBhk) return false;
      }
      if (activeFilters?.furnishing && activeFilters.furnishing.length > 0 && p.furnishing) {
        const matchesFurnishing = activeFilters.furnishing.some(f => f.toLowerCase().replace('-', ' ') === (p.furnishing || '').toLowerCase().replace('-', ' '));
        if (!matchesFurnishing) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0);
      return 0;
    });

  return (
    <View style={styles.container}>
      <TopBar
        title={title || 'Property Listings'}
        subtitle={`${filtered.length} properties found`}
        actions={
          <TouchableOpacity
            onPress={() => push({ name: 'filters' })}
            style={styles.headerButton}
            activeOpacity={0.8}
          >
            <SlidersHorizontal size={16} color="#0F172A" />
          </TouchableOpacity>
        }
      />

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Search size={15} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${type === 'buy' ? 'properties' : type === 'rent' ? 'homes' : 'spaces'}...`}
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Type Filter Chips */}
      <View style={styles.chipsSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
          {['All', type === 'buy' ? 'Apartment' : 'Flat', 'Villa', 'House', 'Plot'].map((chip, i) => (
            <TouchableOpacity
              key={chip}
              style={[styles.chip, i === 0 ? styles.activeChip : styles.inactiveChip]}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipText, i === 0 ? styles.activeChipText : styles.inactiveChipText]}>
                {chip}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity
          onPress={() => setShowSort(true)}
          style={styles.sortButton}
          activeOpacity={0.8}
        >
          <ArrowUpDown size={13} color={colors.textSecondary} />
          <Text style={styles.sortButtonText} numberOfLines={1}>
            {sortOptions.find(s => s.value === sortBy)?.label}
          </Text>
        </TouchableOpacity>

        <LiveLocationButton
          status={locationStatus}
          detectedLabel={detectedLocation}
          onPress={handleLocationClick}
        />
      </View>

      <LiveLocationStatusBanner
        status={locationStatus}
        detectedLabel={detectedLocation}
        errorMessage={locationError}
        onRetry={handleLocationClick}
        onClearError={() => setLocationError('')}
        onClearLocation={() => {
          setDetectedLocation(null);
          setLocationStatus('idle');
        }}
      />

      {/* Listings List */}
      <ScrollView style={styles.listArea} showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
        {filtered.length === 0 ? (
          <EmptyState
            type="search"
            ctaLabel="Clear Filters"
            onCta={() => setSearchQuery('')}
          />
        ) : (
          <View style={styles.gridWrap}>
            {filtered.map(p =>
              p && p.id ? (
                <View key={p.id} style={styles.gridCol}>
                  <PropertyCard property={p} />
                </View>
              ) : null
            )}
          </View>
        )}
      </ScrollView>

      {/* Sort Modal */}
      <Modal
        visible={showSort}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="slide"
        onRequestClose={() => setShowSort(false)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowSort(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Sort By</Text>
            {sortOptions.map(opt => (
              <TouchableOpacity
                key={opt.value}
                onPress={() => { setSortBy(opt.value); setShowSort(false); }}
                style={styles.sortOptionRow}
              >
                <Text style={styles.sortOptionText}>{opt.label}</Text>
                {sortBy === opt.value && (
                  <View style={styles.checkCircle}>
                    <Check size={10} color={colors.textWhite} strokeWidth={3} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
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
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    marginLeft: 8,
    paddingVertical: 0,
    ...Platform.select({
      web: { outlineWidth: 0, outlineStyle: 'none' } as any,
    }),
  },
  chipsSection: {
    height: 48,
    marginTop: 10,
    marginBottom: 8,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 14,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeChip: {
    backgroundColor: '#000000',
  },
  inactiveChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  activeChipText: {
    color: '#FFFFFF',
  },
  inactiveChipText: {
    color: '#374151',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 10,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexShrink: 1,
    minWidth: 0,
  },
  sortButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 6,
    flexShrink: 1,
  },
  listArea: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  gridWrap: {
    flexDirection: 'column',
    gap: 14,
  },
  gridCol: {
    width: '100%',
  },
  listWrap: {
    gap: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    ...dsShadows.modalBackdrop,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    ...dsShadows.bottomSheet,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.tertiary,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.primary,
    marginBottom: 14,
  },
  sortOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.tertiaryLight,
  },
  sortOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.primary,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
