import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { dsColors, dsRadii, dsTypography } from '../theme/designSystem';

interface Props {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  transparent?: boolean;
  actions?: React.ReactNode;
  onBack?: () => void;
}

export default function TopBar({ title, subtitle, showBack = true, transparent = false, actions, onBack }: Props) {
  const { pop } = useApp();
  const { width } = useWindowDimensions();
  const horizontalPadding = width >= 768 ? 24 : 16;

  return (
    <View
      style={[
        styles.container,
        { paddingHorizontal: horizontalPadding },
        transparent ? styles.transparentBg : styles.appBg,
      ]}
    >
      {showBack && (
        <TouchableOpacity
          onPress={onBack ?? pop}
          style={styles.backButton}
          activeOpacity={0.75}
        >
          <ChevronLeft size={20} color={dsColors.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>
      )}
      <View style={styles.titleContainer}>
        {title ? <Text style={styles.title} numberOfLines={1}>{title}</Text> : null}
        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {actions ? <View style={styles.actionsContainer}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: 8,
  },
  appBg: {
    backgroundColor: dsColors.canvas,
    borderBottomWidth: 1,
    borderBottomColor: dsColors.borderLight,
  },
  transparentBg: {
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: dsRadii.full,
    backgroundColor: dsColors.surface,
    borderWidth: 1,
    borderColor: dsColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  title: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 17,
    fontWeight: '600',
    color: dsColors.textPrimary,
  },
  subtitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12,
    color: dsColors.textMuted,
    marginTop: 1,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
