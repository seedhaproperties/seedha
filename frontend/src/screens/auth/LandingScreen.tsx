import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {
  Briefcase,
  Building2,
  FileSignature,
  FileText,
  Home,
  Landmark,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react-native';
import SeedhaLogo from '../../components/SeedhaLogo';
import { SectionHeader } from '../../components';
import { useApp } from '../../context/AppContext';
import { dsColors, dsRadii, dsShadows, dsTypography } from '../../theme/designSystem';
import type { ScreenState } from '../../types';

const HERO_SLIDES = [
  {
    title: 'Find Your\nPerfect Property',
    subtitle: 'Seedha Properties. Seedha Owners. Seedhi Baat.',
    img: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop&auto=format',
    target: { name: 'buyProperties' } as ScreenState,
  },
  {
    title: 'List Your\nProperty Fast',
    subtitle: 'Connect directly with verified buyers and tenants.',
    img: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&h=400&fit=crop&auto=format',
    target: { name: 'postProperty' } as ScreenState,
  },
  {
    title: 'Verified Homes\nZero Hassle',
    subtitle: 'Trusted owners, transparent pricing, instant visits.',
    img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&h=400&fit=crop&auto=format',
    target: { name: 'rentHomes' } as ScreenState,
  },
  {
    title: 'Manage Assets\nWith Ease',
    subtitle: 'End-to-end rent, maintenance & tenant care.',
    img: 'https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?w=600&h=400&fit=crop&auto=format',
    target: { name: 'propertyManagement' } as ScreenState,
  },
];

export default function LandingScreen() {
  const { push, setTab, user, requireAuth } = useApp();
  const [activeSlide, setActiveSlide] = useState(0);
  const { width } = useWindowDimensions();
  const isCompactPhone = width < 400;
  const isWide = width >= 768;

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  const currentHero = HERO_SLIDES[activeSlide];
  const userInitial = (user?.name || 'R').trim().charAt(0).toUpperCase() || 'R';

  const openScreen = (target: ScreenState, label: string) => {
    if (requireAuth) {
      requireAuth(undefined, target, label);
    } else {
      push(target);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Brand Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <SeedhaLogo size="sm" variant="dark" />
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => setTab('profile')}
            style={styles.avatarCircle}
            activeOpacity={0.8}
          >
            {user?.avatarUrl ? (
              <Image
                source={{ uri: user.avatarUrl }}
                style={{ width: 38, height: 38, borderRadius: 19 }}
                resizeMode="cover"
              />
            ) : (
              <User size={18} color="#0F172A" strokeWidth={2.2} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          isWide && styles.scrollContentWide,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Banner Card */}
        <TouchableOpacity
          style={[
            styles.heroCard,
            { overflow: 'hidden', position: 'relative', minHeight: isWide ? 260 : 210, justifyContent: 'flex-end', padding: isWide ? 28 : 20 },
          ]}
          onPress={() => openScreen(currentHero.target, 'Explore Properties')}
          activeOpacity={0.92}
        >
          <Image
            source={{ uri: currentHero.img }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: 'rgba(17, 17, 17, 0.48)' },
            ]}
          />
          <View style={{ zIndex: 2, marginBottom: 14 }}>
            <View style={styles.heroEyebrow}>
              <View style={styles.heroEyebrowDot} />
              <Text style={styles.heroEyebrowText}>Property decisions, simplified</Text>
            </View>
            <Text style={[styles.heroTitle, isWide && { fontSize: 30, lineHeight: 36 }, { color: '#FFFFFF' }]}>
              {currentHero.title}
            </Text>
            <Text style={[styles.heroSubtitle, { color: 'rgba(255, 255, 255, 0.9)' }]}>{currentHero.subtitle}</Text>
          </View>

          {/* Carousel Dots */}
          <View style={[styles.dotsRow, { zIndex: 2, marginTop: 0 }]}>
            {HERO_SLIDES.map((_, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => setActiveSlide(idx)}
                style={[
                  styles.dot,
                  { backgroundColor: 'rgba(255,255,255,0.4)' },
                  activeSlide === idx && [styles.dotActive, { backgroundColor: '#FFFFFF' }],
                ]}
                activeOpacity={0.8}
              />
            ))}
          </View>
        </TouchableOpacity>

        {/* Quick Action Pair: Search Property & Post Property */}
        <View style={styles.twoColRow}>
          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openScreen({ name: 'search' }, 'Search Property')}
            activeOpacity={0.85}
          >
            <View style={[styles.iconBox, { backgroundColor: dsColors.softSage }]}>
              <Search size={20} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Search{'\n'}Property</Text>
              <Text style={styles.quickSub} numberOfLines={2}>Buy or rent your property</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openScreen({ name: 'postProperty' }, 'Post Property')}
            activeOpacity={0.85}
          >
            <View style={[styles.iconBox, { backgroundColor: dsColors.softSage }]}>
              <Building2 size={20} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Post Property</Text>
              <Text style={styles.quickSub} numberOfLines={2}>List your property</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Property Solutions Header */}
        <SectionHeader
          eyebrow="Explore"
          title="Property Solutions"
          subtitle="Buy, rent, share or lease with clear, verified listings."
          style={{ marginBottom: 2 }}
        />

        {/* 4-Column (or 2x2 on compact phones) Category Row */}
        <View style={[styles.fourColRow, isCompactPhone && styles.fourColRowWrap]}>
          <TouchableOpacity
            style={[styles.categoryCard, isCompactPhone && styles.categoryCardHalf]}
            onPress={() => openScreen({ name: 'buyProperties' }, 'Buy')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: dsColors.softSage }]}>
              <Home size={18} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <Text style={styles.catTitle}>Buy</Text>
            <Text style={styles.catSub}>Find your dream home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.categoryCard, isCompactPhone && styles.categoryCardHalf]}
            onPress={() => openScreen({ name: 'rentHomes' }, 'Rent')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: dsColors.softSage }]}>
              <FileText size={18} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <Text style={styles.catTitle}>Rent</Text>
            <Text style={styles.catSub}>Find smart, live better</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.categoryCard, isCompactPhone && styles.categoryCardHalf]}
            onPress={() => openScreen({ name: 'flatmates' }, 'Sharing Flate')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: dsColors.softSage }]}>
              <Users size={18} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <Text style={styles.catTitle}>Sharing Flat</Text>
            <Text style={styles.catSub}>Find shared homes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.categoryCard, isCompactPhone && styles.categoryCardHalf]}
            onPress={() => openScreen({ name: 'commercialSpaces' }, 'Commercial')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: dsColors.softSage }]}>
              <Briefcase size={18} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <Text style={styles.catTitle} numberOfLines={1} adjustsFontSizeToFit>Commercial</Text>
            <Text style={styles.catSub}>Grow your business</Text>
          </TouchableOpacity>
        </View>

        {/* Verify Owner & Property Background Banner */}
        <TouchableOpacity
          style={styles.verifyBanner}
          onPress={() => openScreen({ name: 'ownerVerification' }, 'Verify Owner')}
          activeOpacity={0.88}
        >
          <View style={styles.verifyIconBox}>
            <ShieldCheck size={22} color="#FFFFFF" strokeWidth={2.2} />
          </View>
          <View style={styles.verifyTextCol}>
            <Text style={styles.verifyTitle}>Verify Owner & Property Background</Text>
            <Text style={styles.verifySub}>Explore trusted properties with confidence.</Text>
          </View>
        </TouchableOpacity>

        {/* Home Loans & Rental Agreement */}
        <View style={styles.twoColRow}>
          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openScreen({ name: 'homeLoan' }, 'Home Loans')}
            activeOpacity={0.85}
          >
            <View style={[styles.iconBox, { backgroundColor: dsColors.softSage }]}>
              <Landmark size={20} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Home Loans</Text>
              <Text style={styles.quickSub} numberOfLines={2}>Easy loans for your dream home</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openScreen({ name: 'rentalAgreement' }, 'Rental Agreement')}
            activeOpacity={0.85}
          >
            <View style={[styles.iconBox, { backgroundColor: dsColors.softSage }]}>
              <FileSignature size={20} color={dsColors.forestGreen} strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Rental{'\n'}Agreement</Text>
              <Text style={styles.quickSub} numberOfLines={2}>Easy & legal agreement</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Property Management Card */}
        <TouchableOpacity
          style={styles.managementCard}
          onPress={() => openScreen({ name: 'propertyManagement' }, 'Property Management')}
          activeOpacity={0.88}
        >
          <View style={[styles.iconBox, { backgroundColor: dsColors.softSage }]}>
            <Sparkles size={20} color={dsColors.forestGreen} strokeWidth={2} />
          </View>
          <View style={styles.managementTextCol}>
            <Text style={styles.managementTitle}>Property Management</Text>
            <Text style={styles.managementSub}>Manage properties with ease</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: dsColors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: dsColors.surface,
    borderBottomWidth: 1,
    borderBottomColor: dsColors.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: dsColors.canvas,
    borderWidth: 1,
    borderColor: dsColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 14,
  },
  scrollContentWide: {
    maxWidth: 1080,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  heroCard: {
    backgroundColor: dsColors.surface,
    borderRadius: dsRadii.cardLg,
    padding: 20,
    paddingBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: dsColors.border,
    ...dsShadows.card,
  },
  heroEyebrow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: dsRadii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  heroEyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  heroEyebrowText: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  heroTitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 24,
    fontWeight: '700',
    color: dsColors.textPrimary,
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12.5,
    color: dsColors.textMuted,
    marginTop: 6,
    lineHeight: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  dot: {
    width: 6,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  dotActive: {
    width: 18,
    backgroundColor: dsColors.textPrimary,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quickCard: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: dsColors.surface,
    borderRadius: dsRadii.cardLg,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: dsColors.border,
    ...dsShadows.subtle,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: dsColors.softSageBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTextCol: {
    flex: 1,
    minWidth: 0,
  },
  quickTitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 14,
    fontWeight: '600',
    color: dsColors.textPrimary,
    lineHeight: 18,
  },
  quickSub: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 11.5,
    color: dsColors.textMuted,
    marginTop: 2,
    lineHeight: 15,
  },
  fourColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fourColRowWrap: {
    flexWrap: 'wrap',
  },
  categoryCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: dsColors.surface,
    borderRadius: dsRadii.card,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: dsColors.border,
    ...dsShadows.subtle,
  },
  categoryCardHalf: {
    flexBasis: '48%',
    flexGrow: 1,
  },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: dsColors.softSageBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  catTitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 13,
    fontWeight: '600',
    color: dsColors.textPrimary,
  },
  catSub: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 10.5,
    color: dsColors.textMuted,
    marginTop: 3,
    lineHeight: 14,
  },
  verifyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: dsColors.softSage,
    borderRadius: dsRadii.cardLg,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: dsColors.softSageBorder,
  },
  verifyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: dsColors.forestGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyTextCol: {
    flex: 1,
    minWidth: 0,
  },
  verifyTitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 14.5,
    fontWeight: '700',
    color: dsColors.textPrimary,
  },
  verifySub: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12,
    color: dsColors.forestGreen,
    marginTop: 2,
  },
  managementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: dsColors.surface,
    borderRadius: dsRadii.cardLg,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: dsColors.border,
    ...dsShadows.subtle,
  },
  managementTextCol: {
    flex: 1,
    minWidth: 0,
  },
  managementTitle: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 14.5,
    fontWeight: '600',
    color: dsColors.textPrimary,
  },
  managementSub: {
    fontFamily: dsTypography.fontFamily,
    fontSize: 12,
    color: dsColors.textMuted,
    marginTop: 2,
  },
});
