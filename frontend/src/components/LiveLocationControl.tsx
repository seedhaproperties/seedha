import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertCircle, CheckCircle2, Compass, Navigation, X } from 'lucide-react-native';

export type LocationDetectStatus = 'idle' | 'requesting' | 'success' | 'denied' | 'error';

interface LiveLocationButtonProps {
  status: LocationDetectStatus;
  detectedLabel: string | null;
  onPress: () => void;
}

/** Unified "location" trigger pill matching the app theme (black when active) without overflowing the row. */
export function LiveLocationButton({
  status,
  detectedLabel,
  onPress,
}: LiveLocationButtonProps) {
  const pillText =
    status === 'requesting'
      ? 'Detecting...'
      : detectedLabel
      ? detectedLabel.split(',')[0].trim() || detectedLabel
      : 'location';

  return (
    <TouchableOpacity
      style={[styles.locationBtn, status === 'success' && styles.locationBtnActive]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {status === 'requesting' ? (
        <ActivityIndicator size="small" color="#0F172A" />
      ) : (
        <Compass
          size={16}
          color={status === 'success' ? '#FFFFFF' : '#1E293B'}
          strokeWidth={2.2}
        />
      )}
      <Text
        style={[styles.locationText, status === 'success' && styles.locationTextActive]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {pillText}
      </Text>
    </TouchableOpacity>
  );
}

interface LiveLocationStatusBannerProps {
  status: LocationDetectStatus;
  detectedLabel: string | null;
  errorMessage: string;
  onRetry: () => void;
  onClearError: () => void;
  onClearLocation: () => void;
}

/** Inline success and permission-error banners displayed directly on the listing page. */
export function LiveLocationStatusBanner({
  status,
  detectedLabel,
  errorMessage,
  onRetry,
  onClearError,
  onClearLocation,
}: LiveLocationStatusBannerProps) {
  if ((status === 'denied' || status === 'error') && Boolean(errorMessage)) {
    return (
      <View style={styles.inlineLocationAlert}>
        <AlertCircle size={16} color="#DC2626" style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.inlineLocationAlertText}>{errorMessage}</Text>
        </View>
        <TouchableOpacity onPress={onRetry} style={styles.inlineRetryBtn} activeOpacity={0.8}>
          <Text style={styles.inlineRetryBtnText}>Retry</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onClearError} style={{ padding: 4 }}>
          <X size={15} color="#94A3B8" />
        </TouchableOpacity>
      </View>
    );
  }

  if (status === 'success' && Boolean(detectedLabel)) {
    return (
      <View style={styles.inlineLocationSuccess}>
        <CheckCircle2 size={15} color="#000000" />
        <Text style={styles.inlineLocationSuccessText}>
          Live location: <Text style={{ fontWeight: '700', color: '#000000' }}>{detectedLabel}</Text>
        </Text>
        <TouchableOpacity onPress={onClearLocation} style={{ padding: 2, marginLeft: 'auto' }}>
          <X size={14} color="#64748B" />
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}

const RADIUS_OPTIONS = [
  { id: 9999, label: 'All City' },
  { id: 30, label: '30 km (Nearby)' },
  { id: 60, label: '60 km' },
  { id: 100, label: '100 km' },
];

interface RadiusFilterBarProps {
  selectedRadius: number;
  onSelectRadius: (radius: number) => void;
  isLoading?: boolean;
}

/** Unified radius filter bar used consistently across all property listing screens without GPS pin clutter. */
export function RadiusFilterBar({
  selectedRadius,
  onSelectRadius,
  isLoading = false,
}: RadiusFilterBarProps) {
  return (
    <View style={styles.radiusContainer}>
      <View style={styles.radiusHeaderRow}>
        <View style={styles.radiusTitleBox}>
          <Navigation size={12} color="#0F172A" />
          <Text style={styles.radiusTitleText}>Near you / Radius:</Text>
        </View>
        {isLoading && <ActivityIndicator size="small" color="#0F172A" />}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.radiusPillsRow}
      >
        {RADIUS_OPTIONS.map((opt) => {
          const isActive = selectedRadius === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              onPress={() => onSelectRadius(opt.id)}
              style={[styles.radiusPill, isActive && styles.radiusPillActive]}
              activeOpacity={0.8}
            >
              <Text style={[styles.radiusPillText, isActive && styles.radiusPillTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '52%',
    overflow: 'hidden',
  },
  locationBtnActive: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#000000',
  },
  locationText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    flexShrink: 1,
  },
  locationTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  inlineLocationAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 8,
  },
  inlineLocationAlertText: {
    fontSize: 12.5,
    color: '#B91C1C',
    fontWeight: '500',
    lineHeight: 17,
  },
  inlineRetryBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  inlineRetryBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
  inlineLocationSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 8,
  },
  inlineLocationSuccessText: {
    fontSize: 12.5,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
    lineHeight: 17,
  },
  radiusContainer: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  radiusHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  radiusTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  radiusTitleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  radiusPillsRow: {
    gap: 8,
  },
  radiusPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  radiusPillActive: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  radiusPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#475569',
  },
  radiusPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
