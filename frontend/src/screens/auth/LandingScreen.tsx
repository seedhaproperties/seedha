import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {
  Briefcase,
  Building2,
  FileSignature,
  FileText,
  Home,
  Landmark,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react-native';
import SeedhaLogo from '../../components/SeedhaLogo';
import { useApp } from '../../context/AppContext';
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
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Banner Card */}
        <TouchableOpacity
          style={[styles.heroCard, { overflow: 'hidden', position: 'relative', minHeight: 200, justifyContent: 'flex-end', padding: 20 }]}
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
              { backgroundColor: 'rgba(10, 10, 20, 0.38)' },
            ]}
          />
          <View style={{ zIndex: 2, marginBottom: 14 }}>
            <Text style={[styles.heroTitle, { color: '#FFFFFF' }]}>{currentHero.title}</Text>
            <Text style={[styles.heroSubtitle, { color: 'rgba(255, 255, 255, 0.88)' }]}>{currentHero.subtitle}</Text>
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
            <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
              <Search size={20} color="#2563EB" strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Search{'\n'}Property</Text>
              <Text style={styles.quickSub}>Buy or rent your property</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openScreen({ name: 'postProperty' }, 'Post Property')}
            activeOpacity={0.85}
          >
            <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
              <Building2 size={20} color="#10B981" strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Post Property</Text>
              <Text style={styles.quickSub}>List your property</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Property Solutions Header */}
        <View style={styles.sectionTitleRow}>
          <View style={styles.sectionAccentBar} />
          <Text style={styles.sectionHeading}>Property Solutions</Text>
        </View>

        {/* 4-Column Category Row */}
        <View style={styles.fourColRow}>
          <TouchableOpacity
            style={styles.categoryCard}
            onPress={() => openScreen({ name: 'buyProperties' }, 'Buy')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Home size={18} color="#16A34A" strokeWidth={2} />
            </View>
            <Text style={styles.catTitle}>Buy</Text>
            <Text style={styles.catSub}>Find your dream home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.categoryCard}
            onPress={() => openScreen({ name: 'rentHomes' }, 'Rent')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: '#EFF6FF' }]}>
              <FileText size={18} color="#2563EB" strokeWidth={2} />
            </View>
            <Text style={styles.catTitle}>Rent</Text>
            <Text style={styles.catSub}>Find smart, live better</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.categoryCard}
            onPress={() => openScreen({ name: 'flatmates' }, 'Sharing Flate')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: '#F3E8FF' }]}>
              <Users size={18} color="#9333EA" strokeWidth={2} />
            </View>
            <Text style={styles.catTitle}>Sharing Flate</Text>
            <Text style={styles.catSub}>Find shared homes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.categoryCard}
            onPress={() => openScreen({ name: 'commercialSpaces' }, 'Commercial')}
            activeOpacity={0.85}
          >
            <View style={[styles.catIconBox, { backgroundColor: '#FFF7ED' }]}>
              <Briefcase size={18} color="#EA580C" strokeWidth={2} />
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
            <View style={[styles.iconBox, { backgroundColor: '#FCE7F3' }]}>
              <Landmark size={20} color="#DB2777" strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Home Loans</Text>
              <Text style={styles.quickSub}>Easy loans for your dream home</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => openScreen({ name: 'rentalAgreement' }, 'Rental Agreement')}
            activeOpacity={0.85}
          >
            <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
              <FileSignature size={20} color="#EF4444" strokeWidth={2} />
            </View>
            <View style={styles.quickTextCol}>
              <Text style={styles.quickTitle}>Rental{'\n'}Agreement</Text>
              <Text style={styles.quickSub}>Easy & legal agreement</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Property Management Card */}
        <TouchableOpacity
          style={styles.managementCard}
          onPress={() => openScreen({ name: 'propertyManagement' }, 'Property Management')}
          activeOpacity={0.88}
        >
          <View style={[styles.iconBox, { backgroundColor: '#CCFBF1' }]}>
            <Sparkles size={20} color="#0D9488" strokeWidth={2} />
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
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandTextCol: {
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: '500',
    color: '#0F172A',
    lineHeight: 21,
  },
  brandSub: {
    fontSize: 9,
    fontWeight: '500',
    color: '#64748B',
    letterSpacing: 1.8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chatIconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 14,
  },
  heroCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 16,
    paddingBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heroInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroTextCol: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '500',
    color: '#0F172A',
    lineHeight: 27,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 11,
    color: '#334155',
    marginTop: 8,
    lineHeight: 15,
  },
  heroImage: {
    width: 122,
    height: 112,
    borderRadius: 12,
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
    backgroundColor: '#0F172A',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTextCol: {
    flex: 1,
  },
  quickTitle: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#0F172A',
    lineHeight: 17,
  },
  quickSub: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 13.5,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  sectionAccentBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: '#0F172A',
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '500',
    color: '#0F172A',
  },
  fourColRow: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  catIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  catTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0F172A',
  },
  catSub: {
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 12,
  },
  verifyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  verifyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0369A1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyTextCol: {
    flex: 1,
  },
  verifyTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0F172A',
  },
  verifySub: {
    fontSize: 11,
    color: '#334155',
    marginTop: 2,
  },
  managementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  managementTextCol: {
    flex: 1,
  },
  managementTitle: {
    fontSize: 14.5,
    fontWeight: '500',
    color: '#0F172A',
  },
  managementSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
});
