import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { dsColors, dsRadii, dsTypography } from '../theme/designSystem';

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}: SectionHeaderProps) {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.textColumn}>
        {eyebrow ? (
          <View style={styles.eyebrowPill}>
            <Text style={styles.eyebrowText}>{eyebrow}</Text>
          </View>
        ) : null}
        <Text style={[styles.title, isWide && styles.titleWide]}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} style={styles.actionButton} activeOpacity={0.75}>
          <Text style={styles.actionText}>{actionLabel}</Text>
          <ArrowRight size={14} color={dsColors.forestGreen} strokeWidth={2.2} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    backgroundColor: dsColors.softSage,
    borderWidth: 1,
    borderColor: dsColors.softSageBorder,
    borderRadius: dsRadii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  eyebrowText: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: dsColors.forestGreen,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 20,
    fontWeight: '700',
    color: dsColors.textPrimary,
    lineHeight: 26,
  },
  titleWide: {
    fontSize: 24,
    lineHeight: 30,
  },
  subtitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 13.5,
    color: dsColors.textMuted,
    lineHeight: 20,
    marginTop: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: dsRadii.full,
    backgroundColor: dsColors.surface,
    borderWidth: 1,
    borderColor: dsColors.border,
  },
  actionText: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12.5,
    fontWeight: '600',
    color: dsColors.forestGreen,
  },
});
