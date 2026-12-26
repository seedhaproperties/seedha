import React, { useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';
import { Heart, MapPin, BedDouble, Bath, Square, ShieldCheck, Eye } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import type { Property } from '../types';
import colors from '../theme/colors';

interface Props {
  property: Property;
  compact?: boolean;
  horizontal?: boolean;
}

const getBadge = (type: Property['listingType']) => {
  if (type === 'buy') return { label: 'For Sale', bg: '#111111' };
  if (type === 'rent') return { label: 'For Rent', bg: '#234638' };
  return { label: 'Commercial', bg: '#111111' };
};

export default function PropertyCard({ property, compact = false, horizontal = false }: Props) {
  if (!property || !property.id || !property.title) {
    return null;
  }

  const { push, toggleSaved, savedIds } = useApp();
  const saved = savedIds ? savedIds.has(property.id) : false;
  const badge = getBadge(property.listingType);

  // Micro-animations: Card scale & Heart pop
  const cardScale = useRef(new Animated.Value(1)).current;
  const heartScale = useRef(new Animated.Value(1)).current;
  const isNative = Platform.OS !== 'web';

  const handlePressIn = () => {
    Animated.spring(cardScale, {
      toValue: 0.98,
      useNativeDriver: isNative,
      speed: 20,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(cardScale, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: isNative,
    }).start();
  };

  const handleHeartPress = () => {
    // Spring pop animation
    Animated.sequence([
      Animated.timing(heartScale, {
        toValue: 1.35,
        duration: 120,
        useNativeDriver: isNative,
      }),
      Animated.spring(heartScale, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: isNative,
      }),
    ]).start();

    toggleSaved(property.id);
  };

  if (horizontal) {
    return (
      <Animated.View style={{ transform: [{ scale: cardScale }] }}>
        <TouchableOpacity
          onPress={() => push({ name: 'propertyDetail', params: { property } })}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={styles.horizontalCard}
          activeOpacity={0.92}
        >
          <View style={styles.horizontalImageContainer}>
            <Image source={{ uri: property.image }} style={styles.horizontalImage} />
            <View style={[styles.badge, { backgroundColor: badge.bg, top: 8, left: 8 }]}>
              <Text style={styles.badgeText}>{badge.label}</Text>
            </View>
          </View>
          <View style={styles.horizontalContent}>
            <View>
              <View style={styles.titleRow}>
                <Text style={styles.horizontalTitle} numberOfLines={1}>
                  {property.title}
                </Text>
                {property.verified && (
                  <View style={styles.goldMiniBadge}>
                    <ShieldCheck size={12} color={colors.gold} strokeWidth={2.4} />
                  </View>
                )}
              </View>
              <View style={styles.locationRow}>
                <MapPin size={11} color={colors.textMuted} strokeWidth={2} />
                <Text style={styles.locationText} numberOfLines={1}>
                  {property.location}
                </Text>
              </View>
              <Text style={styles.priceText}>{property.priceLabel}</Text>
            </View>
            <View style={styles.metaRow}>
              {property.bedrooms > 0 && (
                <View style={styles.metaItem}>
                  <BedDouble size={11} strokeWidth={1.5} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{property.bedrooms} Bed</Text>
                </View>
              )}
              <View style={styles.metaItem}>
                <Bath size={11} strokeWidth={1.5} color={colors.textSecondary} />
                <Text style={styles.metaText}>{property.bathrooms} Bath</Text>
              </View>
              <View style={styles.metaItem}>
                <Square size={11} strokeWidth={1.5} color={colors.textSecondary} />
                <Text style={styles.metaText}>{property.area} sq.ft</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  const imgHeight = compact ? 140 : 185;
  const fallbackImage = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800';

  return (
    <Animated.View style={{ transform: [{ scale: cardScale }] }}>
      <TouchableOpacity
        onPress={() => push({ name: 'propertyDetail', params: { property } })}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={styles.verticalCard}
        activeOpacity={0.92}
      >
        <View style={[styles.imageContainer, { height: imgHeight }]}>
          <Image
            source={{ uri: property.image || fallbackImage }}
            style={styles.verticalImage}
            resizeMode="cover"
          />

          {/* Listing Type Badge */}
          <View style={[styles.badge, { backgroundColor: badge.bg, top: 10, left: 10 }]}>
            <Text style={styles.badgeText}>{badge.label}</Text>
          </View>

          {/* Animated Heart Button */}
          <Animated.View style={[styles.heartButtonWrapper, { transform: [{ scale: heartScale }] }]}>
            <TouchableOpacity
              onPress={handleHeartPress}
              style={styles.heartButton}
              activeOpacity={0.8}
            >
              <Heart
                size={16}
                fill={saved ? '#FF385C' : 'transparent'}
                color={saved ? '#FF385C' : '#1A1C1A'}
                strokeWidth={2.2}
              />
            </TouchableOpacity>
          </Animated.View>

          {/* Bottom-left area & Bottom-right Ready to Move chips */}
          <View style={{ position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ backgroundColor: 'rgba(17, 17, 17, 0.78)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '500' }}>
                {property.area ? `${property.area.toLocaleString()} sq.ft` : '1,200 sq.ft'}
              </Text>
            </View>
            <View style={{ backgroundColor: property.verified ? '#EDF2E8' : 'rgba(17, 17, 17, 0.78)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 }}>
              <Text style={{ color: property.verified ? '#234638' : '#FFFFFF', fontSize: 11, fontWeight: '600' }}>
                {property.verified ? 'Ready to Move' : 'Verified'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.cardContent}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Text style={[styles.verticalTitle, { flex: 1 }]} numberOfLines={1}>
              {property.title}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Eye size={14} color="#737373" strokeWidth={2} />
              <Text style={{ fontSize: 12, color: '#737373', fontWeight: '500' }}>
                {(property as any).views ?? (property as any).viewsCount ?? 0}
              </Text>
            </View>
          </View>

          <View style={[styles.locationRow, { marginTop: 4 }]}>
            <MapPin size={12} color="#737373" strokeWidth={2} />
            <Text style={styles.locationText} numberOfLines={1}>
              {property.location}
            </Text>
          </View>

          <View style={{ height: 1, backgroundColor: '#EAEAE7', marginVertical: 10 }} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.verticalPrice}>{property.priceLabel}</Text>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#234638' }}>Explore &rarr;</Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  horizontalCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EAEAE7',
  },
  horizontalImageContainer: {
    width: 120,
    height: 120,
    position: 'relative',
  },
  horizontalImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  horizontalContent: {
    flex: 1,
    minWidth: 0,
    padding: 12,
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  horizontalTitle: {
    fontFamily: colors.fontFamily,
    flex: 1,
    flexShrink: 1,
    marginRight: 6,
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  goldMiniBadge: {
    backgroundColor: colors.goldBg,
    padding: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderGold,
    marginLeft: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  locationText: {
    fontFamily: colors.fontFamily,
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    marginLeft: 4,
    flex: 1,
  },
  priceText: {
    fontFamily: colors.fontFamily,
    fontSize: 14.5,
    fontWeight: '500',
    color: '#0F172A',
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 6,
    gap: 5,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metaText: {
    fontFamily: colors.fontFamily,
    fontSize: 10,
    fontWeight: '500',
    color: '#475569',
    marginLeft: 3,
  },
  badge: {
    position: 'absolute',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  badgeText: {
    fontFamily: colors.fontFamily,
    fontSize: 10,
    fontWeight: '500',
    color: colors.textWhite,
    letterSpacing: 0.3,
  },
  verticalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EAEAE7',
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
  },
  verticalImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heartButtonWrapper: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
  },
  heartButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  verifiedText: {
    fontFamily: colors.fontFamily,
    fontSize: 9.5,
    fontWeight: '500',
    color: '#0F172A',
    marginLeft: 3,
  },
  cardContent: {
    padding: 12,
  },
  verticalTitle: {
    fontFamily: colors.fontFamily,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#0F172A',
  },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 6,
  },
  verticalPrice: {
    fontFamily: colors.fontFamily,
    fontSize: 15,
    fontWeight: '500',
    color: '#0F172A',
  },
  verifiedPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  verifiedPillText: {
    fontFamily: colors.fontFamily,
    fontSize: 9.5,
    fontWeight: '500',
    color: '#0F172A',
  },
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: 8,
  },
});
