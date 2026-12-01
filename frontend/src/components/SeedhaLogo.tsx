import React from 'react';
import { View, Text, StyleSheet, Image, StyleProp, ViewStyle } from 'react-native';

interface Props {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
  variant?: 'blue' | 'dark' | 'white';
}

interface MarkProps {
  size?: 'default' | 'nav' | 'sm' | 'lg';
  dimension?: number;
  style?: StyleProp<ViewStyle>;
  variant?: 'blue' | 'dark' | 'white';
}

export function SeedhaMark({ size = 'default', dimension, style, variant = 'blue' }: MarkProps) {
  const isNav = size === 'nav';
  const isSm = size === 'sm';
  const isLg = size === 'lg';
  const dim = dimension ?? (isNav ? 48 : isSm ? 32 : isLg ? 56 : 40);
  const radius = Math.round(dim * 0.28);
  const iconDim = Math.round(dim * 0.72);

  const bgColor = variant === 'blue' ? '#1D3989' : variant === 'white' ? '#FFFFFF' : '#0A0A14';
  const iconSource =
    variant === 'white'
      ? require('../../assets/logo_icon_black.png')
      : require('../../assets/logo_icon_white.png');

  return (
    <View
      style={[
        styles.markContainer,
        {
          width: dim,
          height: dim,
          borderRadius: radius,
          backgroundColor: bgColor,
        },
        style,
      ]}
    >
      <Image
        source={iconSource}
        style={{ width: iconDim, height: iconDim }}
        resizeMode="contain"
      />
    </View>
  );
}

export default function SeedhaLogo({ size = 'md', light = false, variant = 'blue' }: Props) {
  const scales = { sm: 0.8, md: 1, lg: 1.2 };
  const scale = scales[size];
  const textColor = light ? '#FFFFFF' : '#000000';
  const subColor = light ? 'rgba(255,255,255,0.75)' : '#64748B';

  return (
    <View style={[styles.logoRow, { transform: [{ scale }] }]}>
      <SeedhaMark variant={variant} />
      <View style={styles.textColumn}>
        <Text style={[styles.brandTitle, { color: textColor }]}>Seedha Properties</Text>
        <Text style={[styles.brandSub, { color: subColor }]}>BUY · RENT · SELL · MANAGE</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  markContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textColumn: {
    marginLeft: 10,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.8,
  },
});
