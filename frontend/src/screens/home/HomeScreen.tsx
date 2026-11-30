import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
  useWindowDimensions,
  Easing,
} from 'react-native';
import {
  Menu,
  Bell,
  Search,
  SlidersHorizontal,
  Heart,
  MapPin,
  BedDouble,
  Bath,
  Square,
  House,
  KeyRound,
  Building,
  Building2,
  HardHat,
  HousePlus,
  Landmark,
  FileText,
  UserCheck,
  CheckCircle2,
  ArrowRight,
  User,
  Users,
} from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { properties } from '../../data/properties';
import { api } from '../../services/api';
import type { Property } from '../../types';

const FALLBACK_IMAGE_DATA_URI =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%231E293B"/><stop offset="100%" stop-color="%230F172A"/></linearGradient></defs><rect width="600" height="400" fill="url(%23g)"/><g fill="%2310B981" opacity="0.85"><path d="M300 140 L380 210 L350 210 L350 270 L250 270 L250 210 L220 210 Z"/></g><text x="50%" y="82%" fill="%23E2E8F0" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600" text-anchor="middle">Seedha Properties</text></svg>';

function SafeImage({ source, style, ...rest }: any) {
  const targetUri = source?.uri || FALLBACK_IMAGE_DATA_URI;
  const [imgUri, setImgUri] = useState<string>(targetUri);

  useEffect(() => {
    setImgUri(source?.uri || FALLBACK_IMAGE_DATA_URI);
  }, [source?.uri]);

  return (
    <Image
      {...rest}
      source={{ uri: imgUri }}
      style={style}
      onError={() => {
        setImgUri(FALLBACK_IMAGE_DATA_URI);
      }}
    />
  );
}

// Popular localities in Hyderabad matching the Figma design & screenshot
const POPULAR_LOCATIONS = [
  {
    id: 'loc-1',
    name: 'Jubilee Hills',
    city: 'Hyderabad',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&h=800&fit=crop&auto=format',
  },
  {
    id: 'loc-2',
    name: 'Banjara Hills',
    city: 'Hyderabad',
    image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=800&fit=crop&auto=format',
  },
  {
    id: 'loc-3',
    name: 'Hitec City',
    city: 'Hyderabad',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&h=800&fit=crop&auto=format',
  },
  {
    id: 'loc-4',
    name: 'Gachibowli',
    city: 'Hyderabad',
    image: 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=600&h=800&fit=crop&auto=format',
  },
];

export default function HomeScreen() {
  const { push, savedIds, toggleSaved, notifications, setTab, isAuthenticated, requireAuth, user, refreshUserProfile } = useApp();
  const [activeCategory, setActiveCategory] = useState('buy');
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [liveProperties, setLiveProperties] = useState<Property[]>(properties);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  // Sync latest user profile on mount if authenticated
  useEffect(() => {
    if (isAuthenticated && refreshUserProfile) {
      refreshUserProfile().catch(() => {});
    }
  }, [isAuthenticated, refreshUserProfile]);

  // Reset avatar image error status when avatar URL changes
  useEffect(() => {
    setAvatarLoadFailed(false);
  }, [user?.avatarUrl]);

  useEffect(() => {
    let isMounted = true;
    api.properties.list()
      .then((res: any) => {
        const rawList = res?.properties || res?.data || (Array.isArray(res) ? res : []);
        if (isMounted && rawList.length > 0) {
          const mappedApiProps: Property[] = rawList.map((p: any) => {
            const priceNum = Number(p.price) || 0;
            const areaNum = Number(p.area ?? p.sqft ?? 1200);
            const bedroomsNum = Number(p.bedrooms ?? p.bhk ?? 2);
            const bathroomsNum = Number(p.bathrooms ?? p.baths ?? 2);
            const defaultImg = properties[0]?.image || 'https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?w=800';
            const imgList = Array.isArray(p.images) && p.images.length > 0 ? p.images : (p.image ? [p.image] : [defaultImg]);

            return {
              id: String(p.id),
              title: p.title || 'Seedha Property',
              location: p.location || 'Hyderabad',
              city: p.city || 'Hyderabad',
              price: priceNum,
              priceLabel: p.priceLabel || (priceNum >= 10000000 ? `₹${(priceNum / 10000000).toFixed(2)} Cr` : `₹${priceNum.toLocaleString('en-IN')}`),
              listingType: (p.listingType ? String(p.listingType).toLowerCase() : 'buy') as any,
              propertyType: p.propertyType || 'apartment',
              bedrooms: bedroomsNum,
              bathrooms: bathroomsNum,
              area: areaNum,
              // Legacy aliases for backward compatibility
              bhk: bedroomsNum,
              baths: bathroomsNum,
              sqft: areaNum,
              type: (p.listingType ? String(p.listingType).toLowerCase() : 'buy') as any,
              image: imgList[0] || defaultImg,
              images: imgList,
              featured: Boolean(p.featured),
              verified: Boolean(p.verified),
              floor: p.floor || '2nd Floor',
              furnishing: p.furnishing || 'semi-furnished',
              facing: p.facing || 'East',
              parking: p.parking !== undefined ? Boolean(p.parking) : true,
              amenities: Array.isArray(p.amenities) ? p.amenities : ['Parking', 'Water Supply', 'Power Backup'],
              description: p.description || '',
              ownerName: p.ownerName || 'Property Owner',
              ownerAvatar: p.ownerAvatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80',
              ownerType: (p.ownerType as any) || 'owner',
            };
          });
          // Real database content only
          setLiveProperties(mappedApiProps);
        }
      })
      .catch(() => {
        // Fallback to local properties if backend is offline
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleProtectedNavigate = (screen: any, actionTitle = 'Continue') => {
    if (!isAuthenticated) {
      requireAuth(undefined, screen, actionTitle);
      return;
    }
    push(screen);
  };

  const { width: windowWidth } = useWindowDimensions();
  const spotlightCardWidth = Math.min(windowWidth - 40, 560);
  const [cardWidth, setCardWidth] = useState(spotlightCardWidth);

  useEffect(() => {
    if (windowWidth) {
      setCardWidth(Math.min(windowWidth - 40, 560));
    }
  }, [windowWidth]);

  // Real database properties for the spotlight movement
  const spotlightList = useMemo(() => {
    const dbFeatured = liveProperties.filter((p) => p.featured || p.verified);
    const pool = dbFeatured.length >= 2 ? dbFeatured : liveProperties;
    return pool.length > 0 ? pool.slice(0, 5) : properties.slice(0, 5);
  }, [liveProperties]);

  const [activePropertyIndex, setActivePropertyIndex] = useState(0);
  const imageSlideAnim = useRef(new Animated.Value(0)).current;
  const currentSpotlightProperty =
    spotlightList[activePropertyIndex] || spotlightList[0] || properties[0];
  const spotlightProperty = currentSpotlightProperty;

  // Automatically move to the next database property every 3 seconds
  useEffect(() => {
    if (spotlightList.length <= 1) return;

    const timer = setInterval(() => {
      setActivePropertyIndex((prev) => (prev + 1) % spotlightList.length);
    }, 3000);

    return () => clearInterval(timer);
  }, [spotlightList.length]);

  // Smooth ease-in-out transition between database properties
  useEffect(() => {
    Animated.timing(imageSlideAnim, {
      toValue: activePropertyIndex,
      duration: 650,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [activePropertyIndex]);

  const featuredProperties = liveProperties
    .filter((p) => p.id === 'feat-1' || p.id === 'feat-2' || p.featured)
    .slice(0, 4);

  const recommendedProperties = liveProperties
    .filter((p) => p.id === 'rec-1' || p.id === 'rec-2' || (!p.featured && p.id !== 'spotlight-1'))
    .slice(0, 4);

  const handleCategoryPress = (key: string) => {
    setActiveCategory(key);
    let target: any = null;
    let title = 'Explore';

    switch (key) {
      case 'buy':
        target = { name: 'buyProperties', params: { type: 'buy', title: 'Buy Properties' } };
        title = 'Buy Properties';
        break;
      case 'rent':
        target = { name: 'rentHomes', params: { type: 'rent', title: 'Rent Homes' } };
        title = 'Rent Homes';
        break;
      case 'commercial':
        target = { name: 'commercialSpaces', params: { type: 'commercial', title: 'Commercial Spaces' } };
        title = 'Commercial Spaces';
        break;
      case 'pgHostels':
        target = { name: 'pgHostels', params: { title: 'PG & Hostels' } };
        title = 'PG & Hostels';
        break;
      case 'manage':
        target = { name: 'propertyManagement' };
        title = 'Property Management';
        break;
      case 'loans':
        target = { name: 'homeLoan' };
        title = 'Home Loans';
        break;
      case 'agreements':
        target = { name: 'rentalAgreement' };
        title = 'Rental Agreement';
        break;
      case 'verify':
        target = { name: 'ownerVerification' };
        title = 'Owner Verification';
        break;
      case 'flatmates':
        target = { name: 'flatmates' };
        title = 'Flatmates';
        break;
      default:
        break;
    }

    if (target) {
      if (key === 'buy' || key === 'rent' || key === 'commercial' || key === 'flatmates') {
        push(target);
      } else {
        handleProtectedNavigate(target, title);
      }
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* ── 1. Header Bar ── */}
      <View style={styles.header}>
        {/* Left: Hamburger Menu */}
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => push({ name: 'landing' })}
            activeOpacity={0.7}
            accessibilityLabel="Open navigation menu"
            accessibilityRole="button"
          >
            <Menu size={24} color="#000000" strokeWidth={2.4} />
          </TouchableOpacity>
        </View>

        {/* Center: Complete Seedha Properties branding (Logo + Brand Text) */}
        <TouchableOpacity
          style={styles.headerCenter}
          onPress={() => setTab('home')}
          activeOpacity={0.8}
          accessibilityLabel="Seedha Properties Home"
          accessibilityRole="button"
        >
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../../assets/logo_mark.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <View style={styles.brandTextStack}>
              <Text style={styles.brandTitle} numberOfLines={1}>Seedha</Text>
              <Text style={styles.brandSubtitle} numberOfLines={1}>PROPERTIES</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Right: Notifications & Profile Avatar */}
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.notifButton}
            onPress={() => push({ name: 'notifications' })}
            activeOpacity={0.8}
            accessibilityLabel="Notifications"
            accessibilityRole="button"
          >
            <Bell size={18} color="#1A1C1A" strokeWidth={2.2} />
            {notifications > 0 && <View style={styles.notifDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.profileAvatar}
            onPress={() => {
              if (isAuthenticated) {
                push({ name: 'profile' });
              } else {
                requireAuth(undefined, { name: 'profile' }, 'Profile');
              }
            }}
            activeOpacity={0.8}
            accessibilityLabel="User profile"
            accessibilityRole="button"
          >
            {isAuthenticated && user ? (
              user.avatarUrl && !avatarLoadFailed ? (
                <Image
                  source={{ uri: user.avatarUrl }}
                  style={styles.avatarImg}
                  resizeMode="cover"
                  onError={() => setAvatarLoadFailed(true)}
                />
              ) : user.name && user.name.trim().length > 0 ? (
                <View style={styles.avatarInitialsBox}>
                  <Text style={styles.avatarInitialsText}>
                    {user.name.trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
              ) : (
                <View style={styles.defaultAvatarBox}>
                  <User size={18} color="#0F172A" strokeWidth={2.2} />
                </View>
              )
            ) : (
              <View style={styles.guestAvatarBox}>
                <User size={18} color="#0F172A" strokeWidth={2.2} />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── 2. Search & Filter Bar ── */}
      <View style={styles.searchSection}>
        <View style={styles.searchPill}>
          <TouchableOpacity
            style={styles.searchInputArea}
            onPress={() => push({ name: 'search' })}
            activeOpacity={0.85}
          >
            <Search size={17} color="#747874" strokeWidth={2.2} />
            <Text style={styles.searchPlaceholder} numberOfLines={1}>
              Search localities in Hyderabad, proper...
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => handleProtectedNavigate({ name: 'filters' }, 'Filters')}
            activeOpacity={0.8}
          >
            <SlidersHorizontal size={16} color="#1A1C1A" strokeWidth={2.4} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── 3. Service Categories Horizontal Carousel ── */}
      <View style={styles.categoriesSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContent}
        >
          {/* 1. Buy */}
          {(() => {
            const isHovered = hoveredCategory === 'buy';
            return (
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  activeCategory === 'buy' && styles.categoryCardActive,
                  isHovered && styles.categoryCardHovered,
                ]}
                onPress={() => handleCategoryPress('buy')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('buy'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <Building size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>Buy</Text>
              </TouchableOpacity>
            );
          })()}

          {/* 2. Rent */}
          {(() => {
            const isHovered = hoveredCategory === 'rent';
            return (
              <TouchableOpacity
                style={[styles.categoryCard, isHovered && styles.categoryCardHovered]}
                onPress={() => handleCategoryPress('rent')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('rent'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <KeyRound size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>Rent</Text>
              </TouchableOpacity>
            );
          })()}

          {/* 3. Commercial */}
          {(() => {
            const isHovered = hoveredCategory === 'commercial';
            return (
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  { minWidth: 84 },
                  isHovered && styles.categoryCardHovered,
                ]}
                onPress={() => handleCategoryPress('commercial')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('commercial'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <Building2 size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>
                  Commercial
                </Text>
              </TouchableOpacity>
            );
          })()}

          {/* 3B. PG/Hostels */}
          {(() => {
            const isHovered = hoveredCategory === 'pgHostels';
            return (
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  { minWidth: 84 },
                  isHovered && styles.categoryCardHovered,
                ]}
                onPress={() => handleCategoryPress('pgHostels')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('pgHostels'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <BedDouble size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>
                  PG/Hostels
                </Text>
              </TouchableOpacity>
            );
          })()}

          {/* 4. Manage (Property Management) */}
          {(() => {
            const isHovered = hoveredCategory === 'manage';
            return (
              <TouchableOpacity
                style={[styles.categoryCard, isHovered && styles.categoryCardHovered]}
                onPress={() => handleCategoryPress('manage')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('manage'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <HardHat size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>
                  Manage
                </Text>
              </TouchableOpacity>
            );
          })()}

          {/* 5. Home Loans */}
          {(() => {
            const isHovered = hoveredCategory === 'loans';
            return (
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  { minWidth: 86 },
                  isHovered && styles.categoryCardHovered,
                ]}
                onPress={() => handleCategoryPress('loans')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('loans'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <Landmark size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>
                  Home Loans
                </Text>
              </TouchableOpacity>
            );
          })()}

          {/* 6. Rental Agreements */}
          {(() => {
            const isHovered = hoveredCategory === 'agreements';
            return (
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  { minWidth: 86 },
                  isHovered && styles.categoryCardHovered,
                ]}
                onPress={() => handleCategoryPress('agreements')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('agreements'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <FileText size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>
                  Agreements
                </Text>
              </TouchableOpacity>
            );
          })()}

          {/* 7. Verify Owner */}
          {(() => {
            const isHovered = hoveredCategory === 'verify';
            return (
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  { minWidth: 89 },
                  isHovered && styles.categoryCardHovered,
                ]}
                onPress={() => handleCategoryPress('verify')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('verify'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <UserCheck size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>
                  Verify Owner
                </Text>
              </TouchableOpacity>
            );
          })()}

          {/* 8. Flatmates */}
          {(() => {
            const isHovered = hoveredCategory === 'flatmates';
            return (
              <TouchableOpacity
                style={[
                  styles.categoryCard,
                  { minWidth: 80 },
                  isHovered && styles.categoryCardHovered,
                ]}
                onPress={() => handleCategoryPress('flatmates')}
                activeOpacity={0.8}
                {...({
                  onMouseEnter: () => setHoveredCategory('flatmates'),
                  onMouseLeave: () => setHoveredCategory(null),
                } as any)}
              >
                <View style={[styles.categoryIconBox, isHovered && styles.categoryIconBoxHovered]}>
                  <Users size={20} color="#1E201E" strokeWidth={2} />
                </View>
                <Text style={[styles.categoryText, isHovered && styles.categoryTextHovered]}>
                  Flatmates
                </Text>
              </TouchableOpacity>
            );
          })()}
        </ScrollView>
      </View>

      {/* ── 4. Section - Featured Property Spotlight Card with Auto-Sliding Images ── */}
      <View style={styles.spotlightSection}>
        <TouchableOpacity
          style={styles.spotlightCard}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 50 && Math.abs(w - cardWidth) > 1) {
              setCardWidth(w);
            }
          }}
          onPress={() =>
            handleProtectedNavigate(
              { name: 'propertyDetail', params: { property: currentSpotlightProperty } },
              currentSpotlightProperty?.title || 'Featured Property'
            )
          }
          activeOpacity={0.92}
        >
          {/* Auto-sliding background images track */}
          <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
            <Animated.View
              style={{
                flexDirection: 'row',
                width: cardWidth * spotlightList.length,
                height: '100%',
                transform: [
                  {
                    translateX: imageSlideAnim.interpolate({
                      inputRange:
                        spotlightList.length > 1
                          ? spotlightList.map((_, i) => i)
                          : [0, 1],
                      outputRange:
                        spotlightList.length > 1
                          ? spotlightList.map((_, i) => -i * cardWidth)
                          : [0, 0],
                    }),
                  },
                ],
              }}
            >
              {spotlightList.map((item, itemIdx) => (
                <View key={item.id || itemIdx} style={{ width: cardWidth, height: '100%' }}>
                  <SafeImage
                    source={{ uri: item.image || item.images?.[0] }}
                    style={styles.spotlightImage}
                  />
                </View>
              ))}
            </Animated.View>
          </View>

          {/* Dark Gradient Scrim */}
          <View style={styles.spotlightScrim} />

          {/* Top Floating Badges */}
          <View style={styles.spotlightTopRow}>
            <View style={styles.featuredPill}>
              <View style={styles.featuredDot} />
              <Text style={styles.featuredPillText}>Featured</Text>
            </View>

            {/* Circular Animated Indicator Dots */}
            <View style={styles.carouselDotsRow}>
              {spotlightList.map((_, dotIdx) => {
                const isActive = dotIdx === activePropertyIndex;
                return (
                  <TouchableOpacity
                    key={dotIdx}
                    onPress={() => setActivePropertyIndex(dotIdx)}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  >
                    <View
                      style={[
                        styles.inactiveDot,
                        isActive && styles.activeDot,
                        {
                          width: isActive ? 20 : 5,
                          backgroundColor: isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.4)',
                          opacity: isActive ? 1.0 : 0.45,
                          borderRadius: 9999,
                        },
                      ]}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Save to favorites button */}
            <TouchableOpacity
              style={styles.spotlightFavButton}
              onPress={(e) => {
                e.stopPropagation?.();
                if (currentSpotlightProperty) toggleSaved(currentSpotlightProperty.id);
              }}
              activeOpacity={0.8}
            >
              <Heart
                size={17}
                color={
                  currentSpotlightProperty && savedIds.has(currentSpotlightProperty.id)
                    ? '#FF385C'
                    : '#1A1C1A'
                }
                fill={
                  currentSpotlightProperty && savedIds.has(currentSpotlightProperty.id)
                    ? '#FF385C'
                    : 'transparent'
                }
                strokeWidth={2.2}
              />
            </TouchableOpacity>
          </View>

          {/* Bottom Property Info */}
          <View style={styles.spotlightBottomInfo}>
            <View style={styles.spotlightMainRow}>
              <View style={styles.spotlightTitleCol}>
                <Text style={styles.spotlightTitle} numberOfLines={2}>
                  {currentSpotlightProperty?.title || 'Modern Villa in Jubilee Hills'}
                </Text>
                <View style={styles.spotlightLocationRow}>
                  <MapPin size={12} color="rgba(255, 255, 255, 0.85)" strokeWidth={2.2} />
                  <Text style={styles.spotlightLocationText} numberOfLines={1}>
                    {currentSpotlightProperty?.location || 'Jubilee Hills, Hyderabad, Telangana'}
                  </Text>
                </View>
              </View>

              <Text style={styles.spotlightPrice}>
                {currentSpotlightProperty?.priceLabel ||
                  (currentSpotlightProperty?.price
                    ? currentSpotlightProperty.price >= 10000000
                      ? `₹${(currentSpotlightProperty.price / 10000000).toFixed(1)} Cr`
                      : `₹${currentSpotlightProperty.price.toLocaleString('en-IN')}`
                    : '₹24.5 Cr')}
              </Text>
            </View>

            {/* Frosted Glass Specs Pill Tray */}
            <View style={styles.specsPillTray}>
              <View style={styles.specItem}>
                <BedDouble size={14} color="#FFDBCC" strokeWidth={2.2} />
                <Text style={styles.specText}>
                  {currentSpotlightProperty?.bedrooms ?? (currentSpotlightProperty as any)?.bhk ?? 4} Beds
                </Text>
              </View>
              <View style={styles.specDot} />
              <View style={styles.specItem}>
                <Bath size={14} color="#FFDBCC" strokeWidth={2.2} />
                <Text style={styles.specText}>
                  {currentSpotlightProperty?.bathrooms ?? (currentSpotlightProperty as any)?.baths ?? 5} Baths
                </Text>
              </View>
              <View style={styles.specDot} />
              <View style={styles.specItem}>
                <Square size={13} color="#FFDBCC" strokeWidth={2.2} />
                <Text style={styles.specText}>
                  {Number(
                    currentSpotlightProperty?.area ?? (currentSpotlightProperty as any)?.sqft ?? 6500
                  ).toLocaleString('en-IN')}{' '}
                  sqft
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* ── 5. Popular Locations Section ── */}
      <View style={styles.locationsSection}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>Popular Locations</Text>
            <Text style={styles.sectionSubtitle}>
              Top curated Hyderabad localities
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => handleProtectedNavigate({ name: 'search' }, 'Search Localities')}
            activeOpacity={0.7}
          >
            <Text style={styles.viewAllText}>View all &gt;</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.locationsScroll}
        >
          {POPULAR_LOCATIONS.map((loc) => (
            <TouchableOpacity
              key={loc.id}
              style={styles.locationCard}
              onPress={() =>
                handleProtectedNavigate(
                  {
                    name: 'propertyListing',
                    params: { location: loc.name, title: loc.name },
                  },
                  loc.name
                )
              }
              activeOpacity={0.88}
            >
              <SafeImage source={{ uri: loc.image }} style={styles.locationImage} />
              <View style={styles.locationScrim} />
              <View style={styles.locationTextStack}>
                <Text style={styles.locationName}>{loc.name}</Text>
                <Text style={styles.locationCity}>{loc.city}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── 6. Featured Properties (Horizontal Carousel) ── */}
      <View style={styles.featuredSection}>
        <View style={styles.sectionHeaderPadding}>
          <Text style={styles.sectionTitleBlack}>Featured Properties</Text>
          <Text style={styles.sectionSubtitleMuted}>
            Handpicked properties selected for you
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.featuredScroll}
        >
          {featuredProperties.map((prop) => (
            <TouchableOpacity
              key={prop.id}
              style={styles.featuredCard}
              onPress={() =>
                handleProtectedNavigate(
                  { name: 'propertyDetail', params: { property: prop } },
                  prop.title
                )
              }
              activeOpacity={0.9}
            >
              <View style={styles.featuredCardImageWrapper}>
                <SafeImage source={{ uri: prop.image }} style={styles.featuredCardImage} />

                {/* For Sale / Rent Pill */}
                <View style={[styles.listingTypePill, prop.listingType === 'rent' && { backgroundColor: 'rgba(51, 65, 85, 0.90)' }]}>
                  <Text style={styles.listingTypeText}>
                    {prop.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                  </Text>
                </View>

                {/* Favorite Heart Button */}
                <TouchableOpacity
                  style={styles.smallFavButton}
                  onPress={() => toggleSaved(prop.id)}
                  activeOpacity={0.8}
                >
                  <Heart
                    size={14}
                    color={savedIds.has(prop.id) ? '#FF385C' : '#1A1C1A'}
                    fill={savedIds.has(prop.id) ? '#FF385C' : 'transparent'}
                    strokeWidth={2.2}
                  />
                </TouchableOpacity>

                {/* Bottom Chips on Image */}
                <View style={styles.imageBottomChipsRow}>
                  <View style={styles.chipDark}>
                    <Text style={styles.chipDarkText}>
                      {prop.city || 'Hyderabad'}
                    </Text>
                  </View>
                  <View style={styles.chipBordered}>
                    <Text style={styles.chipBorderedText}>Ready to Move</Text>
                  </View>
                </View>
              </View>

              {/* Card Body Details */}
              <View style={styles.featuredCardBody}>
                <View style={styles.featuredTitleRow}>
                  <Text style={styles.featuredTitle} numberOfLines={1}>
                    {prop.title}
                  </Text>
                  {prop.verified && (
                    <CheckCircle2 size={16} color="#055808" strokeWidth={2.4} />
                  )}
                </View>

                <View style={styles.cardLocationRow}>
                  <MapPin size={11} color="#737373" strokeWidth={2} />
                  <Text style={styles.cardLocationText} numberOfLines={1}>
                    {prop.location}
                  </Text>
                </View>

                <View style={styles.cardDivider} />

                <View style={styles.priceRow}>
                  <Text style={styles.cardPriceText}>{prop.priceLabel}</Text>
                  <Text style={styles.cardExploreText}>Explore &rarr;</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── 7. Section - Promotional Banner ── */}
      <TouchableOpacity
        style={styles.promoBanner}
        onPress={() => handleProtectedNavigate({ name: 'ownerVerification' }, 'Verify Owner')}
        activeOpacity={0.9}
      >
        <View style={styles.promoLeftCol}>
          <Text style={styles.promoEyebrow}>TRUST YOU CAN COUNT ON</Text>
          <Text style={styles.promoHeading}>Verified Owners. Safer Decisions.</Text>
          <Text style={styles.promoDesc}>
            All property documents are verified with sub-registrar records & digital title audit.
          </Text>
        </View>

        <View style={styles.promoArrowButton}>
          <ArrowRight size={16} color="#000000" strokeWidth={2.6} />
        </View>
      </TouchableOpacity>

      {/* ── 8. Recommended Properties (Vertical List) ── */}
      <View style={styles.recommendedSection}>
        <View style={styles.sectionHeaderPadding}>
          <Text style={styles.sectionTitleBlack}>Recommended Properties</Text>
          <Text style={styles.sectionSubtitleMuted}>
            Properties that match your preferences
          </Text>
        </View>

        <View style={styles.recommendedList}>
          {recommendedProperties.map((prop) => (
            <TouchableOpacity
              key={prop.id}
              style={styles.recommendedCard}
              onPress={() =>
                handleProtectedNavigate(
                  { name: 'propertyDetail', params: { property: prop } },
                  prop.title
                )
              }
              activeOpacity={0.92}
            >
              <View style={styles.recommendedImageWrapper}>
                <SafeImage source={{ uri: prop.image }} style={styles.recommendedImage} />

                <View style={[styles.listingTypePill, prop.listingType === 'rent' && { backgroundColor: 'rgba(51, 65, 85, 0.90)' }]}>
                  <Text style={styles.listingTypeText}>
                    {prop.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.smallFavButton}
                  onPress={() => toggleSaved(prop.id)}
                  activeOpacity={0.8}
                >
                  <Heart
                    size={14}
                    color={savedIds.has(prop.id) ? '#FF385C' : '#1A1C1A'}
                    fill={savedIds.has(prop.id) ? '#FF385C' : 'transparent'}
                    strokeWidth={2.2}
                  />
                </TouchableOpacity>

                <View style={styles.imageBottomChipsRow}>
                  <View style={styles.chipDark}>
                    <Text style={styles.chipDarkText}>
                      {prop.area ? `${prop.area.toLocaleString()} sq.ft` : '2,450 sq.ft'}
                    </Text>
                  </View>
                  <View style={styles.chipBordered}>
                    <Text style={styles.chipBorderedText}>Ready to Move</Text>
                  </View>
                </View>
              </View>

              <View style={styles.recommendedBody}>
                <View style={styles.featuredTitleRow}>
                  <Text style={styles.recommendedTitle} numberOfLines={1}>
                    {prop.title}
                  </Text>
                  {prop.verified && (
                    <CheckCircle2 size={18} color="#055808" strokeWidth={2.4} />
                  )}
                </View>

                <View style={styles.cardLocationRow}>
                  <MapPin size={12} color="#737373" strokeWidth={2} />
                  <Text style={styles.cardLocationText} numberOfLines={1}>
                    {prop.location}
                  </Text>
                </View>

                <View style={styles.cardDivider} />

                <View style={styles.priceRow}>
                  <Text style={styles.recPriceText}>{prop.priceLabel}</Text>
                  <Text style={styles.cardExploreText}>Explore &rarr;</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // ── Header Bar ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 64,
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    minWidth: 40,
    zIndex: 2,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    zIndex: 1,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#0A0A14',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandTextStack: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    flexShrink: 1,
  },
  brandTitle: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.4,
  },
  brandSubtitle: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 9,
    fontWeight: '500',
    color: '#737373',
    letterSpacing: 1.8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    zIndex: 2,
  },
  notifButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notifDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 9999,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitialsBox: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitialsText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  guestAvatarBox: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  defaultAvatarBox: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },

  // ── Search & Filter ──
  searchSection: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  searchPill: {
    height: 56,
    backgroundColor: '#FFFFFF',
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 18,
    paddingRight: 6,
    shadowColor: '#1E2822',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 3,
    borderWidth: Platform.OS === 'android' ? 0.8 : 0.5,
    borderColor: '#EFEEEB',
  },
  searchInputArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: '100%',
  },
  searchPlaceholder: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 13.5,
    color: '#747874',
    flex: 1,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 9999,
    backgroundColor: '#EFEEEB',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Categories ──
  categoriesSection: {
    paddingVertical: 8,
  },
  categoriesContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  categoryCard: {
    minWidth: 80,
    height: 88,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 0.5,
    borderColor: '#ECECEC',
    ...Platform.select({
      web: {
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
      } as any,
    }),
  },
  categoryCardActive: {
    borderColor: '#D0D5D0',
  },
  categoryCardHovered: {
    backgroundColor: '#FAFAF8',
    borderColor: '#D8DDD8',
    transform: [{ translateY: -2 }],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  categoryIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F3F4F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    ...Platform.select({
      web: {
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      } as any,
    }),
  },
  categoryIconBoxHovered: {
    backgroundColor: '#E7EAE7',
  },
  categoryText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 12,
    fontWeight: '600',
    color: '#1E201E',
    textAlign: 'center',
    letterSpacing: -0.1,
    ...Platform.select({
      web: {
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      } as any,
    }),
  },
  categoryTextHovered: {
    color: '#0D0E0D',
  },
  verifyOwnerCard: {
    minWidth: 89,
    height: 88,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 0.5,
    borderColor: '#ECECEC',
    ...Platform.select({
      web: {
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
      } as any,
    }),
  },
  verifyOwnerCardHovered: {
    backgroundColor: '#FAFAF8',
    borderColor: '#D8DDD8',
    transform: [{ translateY: -2 }],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  verifyOwnerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F3F4F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  verifyOwnerText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 12,
    fontWeight: '600',
    color: '#1E201E',
    textAlign: 'center',
    letterSpacing: -0.1,
  },

  // ── Spotlight Card ──
  spotlightSection: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  spotlightCard: {
    height: 320,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#EFEEEB',
    shadowColor: '#1E2822',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 32,
    elevation: 8,
    position: 'relative',
    justifyContent: 'space-between',
    padding: 16,
  },
  spotlightImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  spotlightScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(9, 19, 14, 0.42)',
  },
  spotlightTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  featuredPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(9, 19, 14, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  featuredDot: {
    width: 6,
    height: 6,
    borderRadius: 9999,
    backgroundColor: '#FFDBCC',
  },
  featuredPillText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 11,
    fontWeight: '500',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  carouselDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  activeDot: {
    width: 20,
    height: 5,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
  },
  inactiveDot: {
    width: 5,
    height: 5,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  spotlightFavButton: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    backgroundColor: 'rgba(250, 249, 246, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  spotlightBottomInfo: {
    zIndex: 2,
  },
  spotlightMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  spotlightTitleCol: {
    flex: 1,
    marginRight: 10,
  },
  spotlightTitle: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 19,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    lineHeight: 25,
  },
  spotlightLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  spotlightLocationText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  spotlightPrice: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  specsPillTray: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  specText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: 0.3,
  },
  specDot: {
    width: 4,
    height: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },

  // ── Locations ──
  locationsSection: {
    paddingVertical: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1C1A',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 12,
    color: '#434844',
    marginTop: 2,
  },
  viewAllText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 12,
    fontWeight: '600',
    color: '#1A1C1A',
  },
  locationsScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  locationCard: {
    width: 130,
    height: 176,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#EFEEEB',
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 12,
  },
  locationImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  locationScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(9, 19, 14, 0.4)',
  },
  locationTextStack: {
    zIndex: 2,
  },
  locationName: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  locationCity: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 1,
  },

  // ── Featured Properties ──
  featuredSection: {
    paddingVertical: 10,
  },
  sectionHeaderPadding: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitleBlack: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: -0.4,
  },
  sectionSubtitleMuted: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 11,
    fontWeight: '500',
    color: '#737373',
    marginTop: 2,
  },
  featuredScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  featuredCard: {
    width: 245,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  featuredCardImageWrapper: {
    width: '100%',
    height: 140,
    position: 'relative',
    backgroundColor: '#F5F5F5',
  },
  featuredCardImage: {
    width: '100%',
    height: '100%',
  },
  listingTypePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  listingTypeText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  smallFavButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageBottomChipsRow: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chipDark: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 4,
  },
  chipDarkText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 10,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  chipBordered: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderWidth: 1,
    borderColor: '#404040',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 4,
  },
  chipBorderedText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 9,
    fontWeight: '600',
    color: '#E5E5E5',
  },
  featuredCardBody: {
    padding: 12,
  },
  featuredTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featuredTitle: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 14,
    fontWeight: '700',
    color: '#000000',
    flex: 1,
    marginRight: 6,
  },
  cardLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
  },
  cardLocationText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 11,
    color: '#737373',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#E5E5E5',
    marginVertical: 8,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardPriceText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
  },
  cardExploreText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 11,
    fontWeight: '600',
    color: '#000000',
  },

  // ── Promotional Banner ──
  promoBanner: {
    marginHorizontal: 20,
    marginVertical: 14,
    borderRadius: 16,
    backgroundColor: '#09130E',
    borderWidth: 1,
    borderColor: '#262626',
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 4,
  },
  promoLeftCol: {
    flex: 1,
    marginRight: 12,
  },
  promoEyebrow: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#A3A3A3',
    textTransform: 'uppercase',
  },
  promoHeading: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 4,
  },
  promoDesc: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 10,
    color: '#A3A3A3',
    lineHeight: 14,
    marginTop: 4,
  },
  promoArrowButton: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Recommended Properties ──
  recommendedSection: {
    paddingVertical: 10,
  },
  recommendedList: {
    paddingHorizontal: 20,
  },
  recommendedCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 16,
  },
  recommendedImageWrapper: {
    width: '100%',
    height: 170,
    position: 'relative',
    backgroundColor: '#F5F5F5',
  },
  recommendedImage: {
    width: '100%',
    height: '100%',
  },
  recommendedBody: {
    padding: 14,
  },
  recommendedTitle: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
    marginRight: 6,
  },
  recPriceText: {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
});
