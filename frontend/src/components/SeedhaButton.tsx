import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { dsColors, dsRadii, dsTypography } from '../theme/designSystem';

export type SeedhaButtonVariant = 'primary' | 'forest' | 'secondary' | 'sage' | 'ghost';
export type SeedhaButtonSize = 'sm' | 'md' | 'lg';

export interface SeedhaButtonProps {
  label: string;
  onPress: () => void;
  variant?: SeedhaButtonVariant;
  size?: SeedhaButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function SeedhaButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
}: SeedhaButtonProps) {
  const isDisabled = disabled || loading;

  const containerVariantStyle: ViewStyle =
    variant === 'forest'
      ? styles.forestContainer
      : variant === 'secondary'
        ? styles.secondaryContainer
        : variant === 'sage'
          ? styles.sageContainer
          : variant === 'ghost'
            ? styles.ghostContainer
            : styles.primaryContainer;

  const textVariantStyle: TextStyle =
    variant === 'secondary'
      ? styles.secondaryText
      : variant === 'sage'
        ? styles.sageText
        : variant === 'ghost'
          ? styles.ghostText
          : styles.lightText;

  const sizeStyle: ViewStyle =
    size === 'sm' ? styles.sizeSm : size === 'lg' ? styles.sizeLg : styles.sizeMd;

  const textSizeStyle: TextStyle =
    size === 'sm' ? styles.textSm : size === 'lg' ? styles.textLg : styles.textMd;

  const spinnerColor =
    variant === 'secondary' || variant === 'sage' || variant === 'ghost'
      ? dsColors.textPrimary
      : dsColors.textWhite;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      style={[
        styles.base,
        containerVariantStyle,
        sizeStyle,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {leftIcon}
          <Text style={[styles.baseText, textVariantStyle, textSizeStyle, textStyle]} numberOfLines={1}>
            {label}
          </Text>
          {rightIcon}
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: dsRadii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.55,
  },
  primaryContainer: {
    backgroundColor: dsColors.textPrimary,
  },
  forestContainer: {
    backgroundColor: dsColors.forestGreen,
  },
  secondaryContainer: {
    backgroundColor: dsColors.surface,
    borderWidth: 1,
    borderColor: dsColors.border,
  },
  sageContainer: {
    backgroundColor: dsColors.softSage,
    borderWidth: 1,
    borderColor: dsColors.softSageBorder,
  },
  ghostContainer: {
    backgroundColor: 'transparent',
  },
  sizeSm: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  sizeMd: {
    minHeight: 46,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  sizeLg: {
    minHeight: 52,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  baseText: {
    fontFamily: dsTypography.fontFamily,
    fontWeight: '600',
  },
  lightText: {
    color: dsColors.textWhite,
  },
  secondaryText: {
    color: dsColors.textPrimary,
  },
  sageText: {
    color: dsColors.forestGreen,
  },
  ghostText: {
    color: dsColors.textPrimary,
  },
  textSm: {
    fontSize: 12.5,
  },
  textMd: {
    fontSize: 14,
  },
  textLg: {
    fontSize: 15,
  },
});
