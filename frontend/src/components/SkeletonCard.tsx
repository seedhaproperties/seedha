import React from 'react';
import { View, StyleSheet } from 'react-native';
import { dsColors, dsRadii } from '../theme/designSystem';

export function SkeletonCard() {
  return (
    <View style={styles.card}>
      <View style={[styles.skeleton, styles.image]} />
      <View style={styles.content}>
        <View style={[styles.skeleton, styles.line1]} />
        <View style={[styles.skeleton, styles.line2]} />
        <View style={[styles.skeleton, styles.line3]} />
        <View style={styles.row}>
          <View style={[styles.skeleton, styles.badge]} />
          <View style={[styles.skeleton, styles.badge]} />
          <View style={[styles.skeleton, styles.badge]} />
        </View>
      </View>
    </View>
  );
}

export function SkeletonList() {
  return (
    <View style={styles.list}>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: dsColors.surface,
    borderRadius: dsRadii.cardLg,
    borderWidth: 1,
    borderColor: dsColors.border,
    overflow: 'hidden',
    marginBottom: 14,
  },
  skeleton: {
    backgroundColor: dsColors.canvasAlt,
    borderRadius: dsRadii.badge,
  },
  image: {
    height: 170,
    width: '100%',
    borderRadius: 0,
  },
  content: {
    padding: 16,
  },
  line1: {
    height: 16,
    width: '72%',
    marginBottom: 8,
  },
  line2: {
    height: 12,
    width: '48%',
    marginBottom: 14,
  },
  line3: {
    height: 20,
    width: '34%',
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    height: 18,
    width: 54,
    borderRadius: dsRadii.full,
  },
  list: {
    paddingVertical: 8,
  },
});
