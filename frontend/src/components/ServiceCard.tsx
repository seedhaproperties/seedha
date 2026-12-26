import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { dsColors, dsRadii, dsShadows, dsTypography } from '../theme/designSystem';

export interface ServiceCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  badgeText?: string;
  ctaLabel?: string;
  onPress: () => void;
  style?: ViewStyle;
}

export default function ServiceCard({
  title,
  description,
  icon,
  badgeText,
  ctaLabel = 'Open service',
  onPress,
  style,
}: ServiceCardProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.88}
      style={[styles.card, style]}
    >
      <View style={styles.topRow}>
        <View style={styles.iconBadge}>{icon}</View>
        {badgeText ? (
          <View style={styles.badgePill}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {badgeText}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      <Text style={styles.description} numberOfLines={3}>
        {description}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.ctaText}>{ctaLabel}</Text>
        <ArrowRight size={15} color={dsColors.forestGreen} strokeWidth={2.2} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: dsColors.surface,
    borderRadius: dsRadii.cardLg,
    borderWidth: 1,
    borderColor: dsColors.border,
    padding: 18,
    ...dsShadows.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: dsColors.softSage,
    borderWidth: 1,
    borderColor: dsColors.softSageBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    backgroundColor: dsColors.canvas,
    borderWidth: 1,
    borderColor: dsColors.border,
    borderRadius: dsRadii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexShrink: 1,
  },
  badgeText: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: dsColors.textMuted,
  },
  title: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 16,
    fontWeight: '700',
    color: dsColors.textPrimary,
    marginBottom: 6,
  },
  description: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: dsColors.textMuted,
    marginBottom: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: dsColors.borderLight,
  },
  ctaText: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 13,
    fontWeight: '600',
    color: dsColors.forestGreen,
  },
});
