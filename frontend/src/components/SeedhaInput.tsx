import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { dsColors, dsRadii, dsTypography } from '../theme/designSystem';

export interface SeedhaInputProps extends TextInputProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export default function SeedhaInput({
  label,
  helperText,
  errorText,
  leftAdornment,
  rightAdornment,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}: SeedhaInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.inputBox,
          focused && styles.inputBoxFocused,
          Boolean(errorText) && styles.inputBoxError,
        ]}
      >
        {leftAdornment ? <View style={styles.adornment}>{leftAdornment}</View> : null}
        <TextInput
          placeholderTextColor={dsColors.textMuted}
          style={[styles.input, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {rightAdornment ? <View style={styles.adornment}>{rightAdornment}</View> : null}
      </View>
      {errorText ? (
        <Text style={styles.errorText}>{errorText}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 13,
    fontWeight: '600',
    color: dsColors.textPrimary,
    marginBottom: 6,
  },
  inputBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: dsColors.surface,
    borderWidth: 1,
    borderColor: dsColors.border,
    borderRadius: dsRadii.input,
    paddingHorizontal: 14,
    gap: 10,
  },
  inputBoxFocused: {
    borderColor: dsColors.textPrimary,
  },
  inputBoxError: {
    borderColor: dsColors.error,
  },
  adornment: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: dsTypography.fontFamily,
    fontSize: 14,
    color: dsColors.textPrimary,
    paddingVertical: 10,
  },
  helperText: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12,
    color: dsColors.textMuted,
    marginTop: 5,
  },
  errorText: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12,
    color: dsColors.error,
    marginTop: 5,
  },
});
