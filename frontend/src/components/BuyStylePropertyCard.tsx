import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Heart, MapPin } from 'lucide-react-native';

export interface BuyStylePropertyCardProps {
  image: string;
  badgeText: string;
  leftChipText: string;
  rightChipText: string;
  title: string;
  views?: number;
  location: string;
  priceText: string;
  isFav: boolean;
  onPress: () => void;
  onToggleFav: () => void;
}

export default function BuyStylePropertyCard({
  image,
  badgeText,
  leftChipText,
  rightChipText,
  title,
  views = 0,
  location,
  priceText,
  isFav,
  onPress,
  onToggleFav,
}: BuyStylePropertyCardProps) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.92}
    >
      <View style={styles.cardImageContainer}>
        <Image
          source={{ uri: image }}
          style={styles.cardImage}
          resizeMode="cover"
        />

        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>

        <TouchableOpacity
          style={styles.heartCircle}
          onPress={(e) => {
            e.stopPropagation?.();
            onToggleFav();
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

        <View style={styles.bottomChipsRow}>
          <View style={styles.bottomChip}>
            <Text style={styles.bottomChipText} numberOfLines={1}>
              {leftChipText}
            </Text>
          </View>
          <View style={styles.bottomChip}>
            <Text style={styles.bottomChipText} numberOfLines={1}>
              {rightChipText}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.cardContent}>
        <View style={styles.titleRow}>
          <Text style={[styles.cardTitle, { flex: 1 }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.viewsText}>👁 {views}</Text>
        </View>

        <View style={styles.locationRow}>
          <MapPin size={11} color="#94A3B8" strokeWidth={2} />
          <Text style={styles.cardLocation} numberOfLines={1}>
            {location}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.footerRow}>
          <Text style={styles.cardPrice}>{priceText}</Text>
          <Text style={styles.exploreText}>Explore &rarr;</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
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
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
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
  bottomChipsRow: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  bottomChip: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    maxWidth: '48%',
  },
  bottomChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '500',
  },
  cardContent: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  viewsText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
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
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardPrice: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  exploreText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#0F172A',
  },
});
