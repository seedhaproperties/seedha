import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { ChevronLeft, Search, Clock, MapPin, TrendingUp, X, Hash } from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme/colors';
import { properties } from '../../data/properties';
import { api } from '../../services/api';
import PropertyCard from '../../components/PropertyCard';
import type { ListingType, Property } from '../../types';

const popularLocations = [
  { name: 'Madhapur, Hyderabad - 500081', locality: 'Madhapur', city: 'Hyderabad', pincode: '500081', count: '234 properties' },
  { name: 'Gachibowli, Hyderabad - 500032', locality: 'Gachibowli', city: 'Hyderabad', pincode: '500032', count: '187 properties' },
  { name: 'Kondapur, Hyderabad - 500084', locality: 'Kondapur', city: 'Hyderabad', pincode: '500084', count: '145 properties' },
  { name: 'Madhurawada, Vizag - 530048', locality: 'Madhurawada', city: 'Vizag', pincode: '530048', count: '98 properties' },
  { name: 'Gajuwaka, Vizag - 530026', locality: 'Gajuwaka', city: 'Vizag', pincode: '530026', count: '84 properties' },
  { name: 'Jubilee Hills, Hyderabad - 500033', locality: 'Jubilee Hills', city: 'Hyderabad', pincode: '500033', count: '76 properties' },
  { name: 'Banjara Hills, Hyderabad - 500034', locality: 'Banjara Hills', city: 'Hyderabad', pincode: '500034', count: '65 properties' },
];

const RECENT_SEARCHES_KEY = 'seedha_recent_searches';

export default function SearchScreen() {
  const { pop, push, currentScreen, activeFilters } = useApp();
  const searchType = ((currentScreen.params?.type as ListingType) || 'buy');
  const [query, setQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(true);
  const [recentListItems, setRecentListItems] = useState<string[]>(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {}
    }
    return [];
  });
  const [liveProperties, setLiveProperties] = useState<Property[]>([]);
  const [apiSuggestions, setApiSuggestions] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;
    api.properties
      .list()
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
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (query.trim().length >= 1) {
      api.properties
        .getLocationSuggestions(query.trim())
        .then((data) => {
          if (isMounted && Array.isArray(data)) {
            setApiSuggestions(data);
          }
        })
        .catch(() => {});
    } else {
      setApiSuggestions([]);
    }
    return () => {
      isMounted = false;
    };
  }, [query]);

  const allSearchable = useMemo(() => {
    const combined = [...liveProperties, ...properties];
    const seen = new Set<string>();
    return combined.filter((p) => {
      if (!p.id || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [liveProperties]);

  const cleanQ = query.toLowerCase().trim();
  const hasActiveFilters = Boolean(
    activeFilters &&
      ((activeFilters.locations?.length ?? 0) > 0 ||
        (activeFilters.bhk?.length ?? 0) > 0 ||
        (activeFilters.propertyType?.length ?? 0) > 0 ||
        (activeFilters.furnishing?.length ?? 0) > 0 ||
        (activeFilters.parking?.length ?? 0) > 0 ||
        (activeFilters.budgetMax && activeFilters.budgetMax < 100000) ||
        activeFilters.verifiedOnly)
  );

  const results =
    cleanQ.length > 1 || hasActiveFilters
      ? allSearchable.filter((p: any) => {
          if (
            cleanQ.length > 1 &&
            !(
              p.title.toLowerCase().includes(cleanQ) ||
              p.location.toLowerCase().includes(cleanQ) ||
              p.city.toLowerCase().includes(cleanQ) ||
              p.pincode?.includes(cleanQ)
            )
          ) {
            return false;
          }
          if (activeFilters?.locations?.length) {
            const locMatch = activeFilters.locations.some(
              (loc) =>
                p.city.toLowerCase().includes(loc.toLowerCase()) ||
                p.location.toLowerCase().includes(loc.toLowerCase())
            );
            if (!locMatch) return false;
          }
          if (activeFilters?.bhk?.length) {
            const bhkMatch = activeFilters.bhk.some((b) => {
              if (b.includes('5+')) return (p.bedrooms || 0) >= 5;
              const num = parseInt(b, 10);
              return !Number.isNaN(num) && p.bedrooms === num;
            });
            if (!bhkMatch) return false;
          }
          if (activeFilters?.propertyType?.length) {
            const typeMatch = activeFilters.propertyType.some(
              (t) =>
                (p.propertyType || '').toLowerCase().includes(t.toLowerCase()) ||
                p.title.toLowerCase().includes(t.toLowerCase())
            );
            if (!typeMatch) return false;
          }
          if (activeFilters?.furnishing?.length) {
            const furnMatch = activeFilters.furnishing.some((f) =>
              (p.furnishing || '').toLowerCase().includes(f.toLowerCase())
            );
            if (!furnMatch) return false;
          }
          if (activeFilters?.parking?.length) {
            if (activeFilters.parking.includes('Available') && (!p.parking || p.parking === 'None')) {
              return false;
            }
          }
          if (activeFilters?.budgetMax && activeFilters.budgetMax < 100000) {
            if (p.price > activeFilters.budgetMax) return false;
          }
          if (activeFilters?.verifiedOnly && !p.verified) {
            return false;
          }
          return true;
        })
      : [];

  return (
    <View style={styles.container}>
      {/* Search Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={pop} style={styles.backCircle} activeOpacity={0.8}>
          <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2.5} />
        </TouchableOpacity>
        <View style={[styles.searchBar, isSearchFocused && styles.searchBarFocused]}>
          <Search
            size={16}
            color={isSearchFocused ? '#111827' : colors.textMuted}
            strokeWidth={2.2}
          />
          <TextInput
            autoFocus
            style={styles.searchInput}
            placeholder="Search by city, locality, project, or PIN..."
            placeholderTextColor="#94A3B8"
            selectionColor="#111827"
            underlineColorAndroid="transparent"
            returnKeyType="search"
            value={query}
            onChangeText={setQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
          />
          {query ? (
            <TouchableOpacity
              onPress={() => setQuery('')}
              style={styles.clearInputBtn}
              activeOpacity={0.7}
            >
              <X size={13} color="#475569" strokeWidth={2.5} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
        {/* Suggestions while typing */}
        {query.length >= 1 && apiSuggestions.length > 0 && (
          <View style={styles.sectionPadding}>
            <Text style={styles.suggestionsHeaderTitle}>Location & Pincode Suggestions</Text>
            <View style={styles.cardContainer}>
              {apiSuggestions.map((item, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => {
                    setQuery(item.locality);
                    push({
                      name: 'propertyListing',
                      params: {
                        type: searchType,
                        title: `${item.locality}, ${item.city}`,
                        location: item.locality,
                        city: item.city,
                        pincode: item.pincode,
                      },
                    });
                  }}
                  style={styles.suggestionRow}
                >
                  <View style={styles.suggestionIconBox}>
                    <MapPin size={16} color="#0F172A" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.suggestionTitleText}>
                      {item.locality}, <Text style={styles.suggestionCityText}>{item.city}</Text>
                    </Text>
                    <Text style={styles.suggestionPincodeText}>PIN: {item.pincode}</Text>
                  </View>
                  <View style={styles.pincodePill}>
                    <Text style={styles.pincodePillText}>{item.pincode}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Results */}
        {results.length > 0 && (
          <View style={styles.sectionPadding}>
            <Text style={styles.sectionHeader}>{results.length} Properties Found</Text>
            <View style={styles.resultsList}>
              {results.map((p: Property) => <PropertyCard key={p.id} property={p} horizontal />)}
            </View>
          </View>
        )}

        {/* Recent Searches */}
        {!query && (
          <View style={styles.sectionPadding}>
            {recentListItems.length > 0 && (
              <>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionHeader}>Recent Searches</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setRecentListItems([]);
                      if (typeof window !== 'undefined' && window.localStorage) {
                        try { window.localStorage.removeItem(RECENT_SEARCHES_KEY); } catch {}
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.clearText}>Clear</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.recentList}>
                  {recentListItems.map(s => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setQuery(s)}
                      style={styles.recentRow}
                      activeOpacity={0.8}
                    >
                      <Clock size={15} color={colors.textMuted} />
                      <Text style={styles.recentText}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Popular Locations */}
            <View style={[styles.rowCenter, { marginTop: 20, marginBottom: 10 }]}>
              <TrendingUp size={14} color="#0F172A" />
              <Text style={[styles.sectionHeader, { marginBottom: 0, marginLeft: 6, color: '#0F172A' }]}>Popular Locations</Text>
            </View>
            <View style={styles.popularList}>
              {popularLocations.map(loc => (
                <TouchableOpacity
                  key={loc.name}
                  onPress={() => push({ name: 'propertyListing', params: { type: searchType, title: `Properties in ${loc.name}`, location: loc.name.split(',')[0] } })}
                  style={styles.locationRow}
                  activeOpacity={0.8}
                >
                  <View style={styles.locationIconBox}>
                    <MapPin size={14} color="#0F172A" />
                  </View>
                  <View style={styles.locationTextCol}>
                    <Text style={styles.locationTitle}>{loc.name}</Text>
                    <Text style={styles.locationSub}>{loc.count}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.tertiaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 46,
    marginLeft: 10,
  },
  searchBarFocused: {
    backgroundColor: '#FFFFFF',
    borderColor: '#111827',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#0F172A',
    marginLeft: 10,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    ...Platform.select({
      web: {
        outlineStyle: 'none',
        outlineWidth: 0,
      } as any,
    }),
  },
  clearInputBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  scrollArea: {
    flex: 1,
  },
  sectionPadding: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cardContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 2,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  suggestionText: {
    fontSize: 13,
    color: colors.textPrimary,
    marginLeft: 10,
  },
  suggestionsHeaderTitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  suggestionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  suggestionTitleText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  suggestionCityText: {
    fontWeight: '400',
    color: colors.textSecondary,
  },
  suggestionPincodeText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  pincodePill: {
    backgroundColor: colors.tertiaryBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pincodePillText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  resultsList: {
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0F172A',
  },
  recentList: {
    gap: 8,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1,
  },
  recentText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textPrimary,
    marginLeft: 10,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  popularList: {
    gap: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1,
  },
  locationIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.tertiaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTextCol: {
    marginLeft: 10,
  },
  locationTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  locationSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
});
