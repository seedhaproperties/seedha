import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image as RNImage,
  Platform,
  LayoutAnimation,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  ChevronLeft,
  ShieldCheck,
  CheckCircle2,
  Building,
  House,
  User,
  Phone,
  Check,
  Clock,
  Users,
  KeyRound,
  IndianRupee,
  Wrench,
  ClipboardList,
  ArrowRight,
  DoorOpen,
  Plus,
  X,
} from 'lucide-react-native';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { PaymentGatewayModal } from '../../components/PaymentGatewayModal';
import colors from '../../theme/colors';

export default function PropertyManagementScreen() {
  const { pop, user } = useApp();

  const [viewMode, setViewMode] = useState<'overview' | 'propertyDetails' | 'ownerDetails' | 'chooseSupport' | 'reviewRequest' | 'tracking'>('overview');
  const [fullSupportExpanded, setFullSupportExpanded] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([
    'tenant_mgmt',
    'rent_collection',
    'inspections',
    'vacancy',
  ]);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [ownerPincode, setOwnerPincode] = useState('');
  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [ownerPhone, setOwnerPhone] = useState(user?.phone || '');
  const [selectedPropertyType, setSelectedPropertyType] = useState('Apartment');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('Bangalore');
  const [stateName, setStateName] = useState('Karnataka');
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showTenantVisitingPayment, setShowTenantVisitingPayment] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<any | null>(null);
  const fileInputRef = useRef<any>(null);

  const compressImage = (file: File): Promise<string> => {
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const rawData = (e.target?.result as string) || '';
        if (typeof window === 'undefined' || typeof document === 'undefined') {
          resolve(rawData);
          return;
        }

        const img = new (window as any).Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const maxDim = 1200;
            let width = img.width;
            let height = img.height;

            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const compressed = canvas.toDataURL('image/jpeg', 0.8);
              resolve(compressed);
            } else {
              resolve(rawData);
            }
          } catch {
            resolve(rawData);
          }
        };
        img.onerror = () => resolve(rawData);
        img.src = rawData;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  const handleFileInputChange = async (e: any) => {
    const files: File[] = Array.from(e.target?.files || []);
    if (!files.length) return;

    if (photos.length + files.length > 10) {
      Alert.alert('Limit Reached', 'You can upload up to 10 photos in total.');
    }

    const availableSlots = Math.max(0, 10 - photos.length);
    const selectedFiles = files.slice(0, availableSlots);
    if (!selectedFiles.length) return;

    setIsUploadingPhoto(true);
    try {
      // 1. Instant local object URLs for 0ms immediate preview
      const instantUrls = selectedFiles.map((file) => {
        try {
          if (typeof window !== 'undefined' && window.URL && window.URL.createObjectURL) {
            return window.URL.createObjectURL(file);
          }
        } catch { }
        return '';
      }).filter(Boolean);

      const immediateList = instantUrls.length === selectedFiles.length
        ? instantUrls
        : (await Promise.all(selectedFiles.map(compressImage))).filter(Boolean);

      if (!immediateList.length) return;

      // Immediately show user's uploaded photos in the preview so they NEVER see a blank box
      setPhotos((prev) => [...prev, ...immediateList]);

      // 2. Background upload to Cloudinary/server
      try {
        const compressedList = await Promise.all(selectedFiles.map(compressImage));
        const uploadPromises = compressedList.map(async (base64, fileIdx) => {
          try {
            if (!base64) return immediateList[fileIdx] || '';
            const res = await api.uploads.uploadImage({
              imageBase64: base64,
              folder: 'seedha-properties/property-management',
            });
            if (res?.url && res.url.startsWith('http')) {
              return res.url;
            }
            return base64 || immediateList[fileIdx] || '';
          } catch {
            return base64 || immediateList[fileIdx] || '';
          }
        });

        const uploadedUrls = await Promise.all(uploadPromises);
        setPhotos((current) =>
          current.map((p) => {
            const idx = immediateList.indexOf(p);
            return idx !== -1 && uploadedUrls[idx] ? uploadedUrls[idx] : p;
          }),
        );
      } catch (uploadErr) {
        console.warn('[PropertyManagement] Background photo upload notice:', uploadErr);
      }
    } catch (err) {
      console.error('[PropertyManagement] Error reading photos:', err);
    } finally {
      setIsUploadingPhoto(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const handleUploadPhoto = async () => {
    if (photos.length >= 10) {
      Alert.alert('Limit Reached', 'You can upload up to 10 photos.');
      return;
    }

    if (Platform.OS === 'web' && fileInputRef.current) {
      fileInputRef.current.click();
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Required', 'Please allow gallery access to upload property photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets?.length) {
      const available = Math.max(0, 10 - photos.length);
      const picked = result.assets.slice(0, available).map((a) =>
        a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri
      );
      setPhotos((prev) => [...prev, ...picked]);
    }

    if (typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.multiple = true;
      input.style.display = 'none';
      document.body.appendChild(input);
      input.onchange = (e: any) => {
        handleFileInputChange(e);
        setTimeout(() => {
          if (input.parentNode) input.parentNode.removeChild(input);
        }, 1000);
      };
      input.click();
    } else {
      const samplePhotos = [
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&q=80',
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80',
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80',
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80',
      ];
      const nextPhoto = samplePhotos[photos.length % samplePhotos.length];
      setPhotos([...photos, nextPhoto]);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await api.propertyManagement.submit({
        ownerName: ownerName || user?.name || 'Property Owner',
        ownerPhone: ownerPhone || user?.phone || '+91 9876543210',
        flatDetails: `${selectedPropertyType} in ${locality || 'Bangalore'}`,
        address: `${locality || 'Indiranagar'}, ${city || 'Bangalore'}, ${stateName || 'Karnataka'} - ${pincode || '560038'}`,
        city: city || 'Bangalore',
        locality: locality || 'Indiranagar',
        serviceRequested: `Full Property Care (${selectedPropertyType})`,
        photos,
      });
      setSubmittedRequest(res.request);
    } catch {
      // Local fallback for smooth UI demo
      setSubmittedRequest({
        id: `pm-${Date.now()}`,
        ownerName: ownerName || user?.name || 'Property Owner',
        ownerPhone: ownerPhone || user?.phone || '+91 9876543210',
        flatDetails: `${selectedPropertyType} in ${locality || 'Bangalore'}`,
        address: `${locality || 'Indiranagar'}, ${city || 'Bangalore'}, ${stateName || 'Karnataka'} - ${pincode || '560038'}`,
        city: city || 'Bangalore',
        locality: locality || 'Indiranagar',
        serviceRequested: `Full Property Care (${selectedPropertyType})`,
        photos,
        status: 'SUBMITTED',
        locationMatched: true,
      });
    } finally {
      setLoading(false);
    }
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // SUCCESS / SUBMITTED SCREEN matching media_1794719970441_57f8587c.png
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (submittedRequest) {
    const serviceCountText = `${selectedServices.length || 2} management services`;

    return (
      <SafeAreaView style={styles.successScreenContainer}>
        <View style={styles.successScreenContent}>
          {/* Green Checkmark Circle */}
          <View style={styles.successIconBadgeCircle}>
            <CheckCircle2 size={44} color="#16A34A" strokeWidth={2.4} />
          </View>

          {/* Title & Subtitle */}
          <Text style={styles.successScreenTitle}>Management request received</Text>
          <Text style={styles.successScreenSubtitle}>
            Your dedicated property manager will call within two business hours to verify the property and share the plan.
          </Text>

          {/* Summary Card */}
          <View style={styles.successInfoCardWhite}>
            <View style={styles.successInfoCardRow}>
              <Text style={styles.successInfoCardLabel}>Request ID</Text>
              <Text style={styles.successInfoCardValue}>SPM-24018</Text>
            </View>

            <View style={styles.successInfoCardDivider} />

            <View style={styles.successInfoCardRow}>
              <Text style={styles.successInfoCardLabel}>Selected support</Text>
              <Text style={styles.successInfoCardValue}>{serviceCountText}</Text>
            </View>
          </View>

          {/* Bottom Back Button */}
          <TouchableOpacity
            style={styles.successBackBlackBtn}
            onPress={pop}
            activeOpacity={0.88}
          >
            <Text style={styles.successBackBlackBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 1. OVERVIEW SCREEN matching media_1794718885080_5e60b008.jpg
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (viewMode === 'overview') {
    return (
      <SafeAreaView style={styles.container}>
        {/* Top Header */}
        <View style={styles.pmCustomHeader}>
          <TouchableOpacity onPress={pop} style={styles.pmBackCircleBtn} activeOpacity={0.8}>
            <ChevronLeft size={22} color="#111827" strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.pmHeaderTitleCol}>
            <Text style={styles.pmCustomHeaderTitle}>Property Management</Text>
            <Text style={styles.pmCustomHeaderSubtitle}>Reliable care for your property</Text>
          </View>
        </View>

        <ScrollView
          style={styles.pmScrollArea}
          contentContainerStyle={{ paddingBottom: 110 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Dark/Image Card */}
          <View style={styles.pmHeroCardContainer}>
            <RNImage
              source={{
                uri: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&q=80',
              }}
              style={styles.pmHeroCardImage}
            />
            <View style={styles.pmHeroDarkOverlay} />
            <View style={styles.pmHeroContentWrap}>
              <View style={styles.pmHeroShieldBox}>
                <ShieldCheck size={22} color="#FFFFFF" strokeWidth={2} />
              </View>
              <Text style={styles.pmHeroMainTitle}>
                Your property.{'\n'}Professionally managed.
              </Text>
              <Text style={styles.pmHeroSubtitle}>
                One team for tenants, rent, maintenance and regular inspections.
              </Text>
            </View>
          </View>

          {/* Tenant Visit Guide Promo Card */}
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              padding: 12,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              marginHorizontal: 16,
              marginBottom: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#DBEAFE',
                }}
              >
                <KeyRound size={16} color="#0F172A" strokeWidth={2} />
              </View>
              <Text style={{ fontSize: 14, fontWeight: '500', color: '#0F172A', fontFamily: 'Poppins_500Medium' }}>
                Tenant Visit Guide
              </Text>
            </View>

            <Text style={{ fontSize: 11.5, color: '#475569', lineHeight: 16, marginTop: 8, fontFamily: 'Poppins_400Regular' }}>
              Live in Hyderabad but rent out a flat in Vizag? Book once and Seedha will match you with an available local guide who can show your flat to multiple prospective tenants.
            </Text>

            <TouchableOpacity
              onPress={() => {
                setSelectedServices(['tenant_visiting']);
                setViewMode('propertyDetails');
              }}
              activeOpacity={0.88}
              style={{
                marginTop: 10,
                backgroundColor: '#0F172A',
                borderRadius: 10,
                paddingVertical: 10,
                paddingHorizontal: 14,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '500', fontFamily: 'Poppins_500Medium' }}>
                Book a visit guide
              </Text>
              <ArrowRight size={15} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* Section Heading */}
          <Text style={styles.pmSectionHeading}>Everything handled for you</Text>

          {/* Card 1: Tenant Management */}
          <View style={styles.pmFeatureCard}>
            <View style={styles.pmFeatureIconBox}>
              <Users size={20} color="#111827" strokeWidth={2} />
            </View>
            <View style={styles.pmFeatureTextCol}>
              <Text style={styles.pmFeatureTitle}>Tenant Management</Text>
              <Text style={styles.pmFeatureSubtitle}>Screening, move-in and support</Text>
            </View>
          </View>

          {/* Card 2: Rent Collection */}
          <View style={styles.pmFeatureCard}>
            <View style={styles.pmFeatureIconBox}>
              <IndianRupee size={20} color="#111827" strokeWidth={2.2} />
            </View>
            <View style={styles.pmFeatureTextCol}>
              <Text style={styles.pmFeatureTitle}>Rent Collection</Text>
              <Text style={styles.pmFeatureSubtitle}>On-time rent and statements</Text>
            </View>
          </View>

          {/* Card 3: Maintenance */}
          <View style={styles.pmFeatureCard}>
            <View style={styles.pmFeatureIconBox}>
              <Wrench size={20} color="#111827" strokeWidth={2} />
            </View>
            <View style={styles.pmFeatureTextCol}>
              <Text style={styles.pmFeatureTitle}>Maintenance</Text>
              <Text style={styles.pmFeatureSubtitle}>Verified repair professionals</Text>
            </View>
          </View>

          {/* Card 4: Inspections & Vacancy */}
          <View style={styles.pmFeatureCard}>
            <View style={styles.pmFeatureIconBox}>
              <ClipboardList size={20} color="#111827" strokeWidth={2} />
            </View>
            <View style={styles.pmFeatureTextCol}>
              <Text style={styles.pmFeatureTitle}>Inspections & Vacancy</Text>
              <Text style={styles.pmFeatureSubtitle}>
                Periodic audits, damage reports,tenant sourcing
              </Text>
            </View>
          </View>

          {/* Card 5: Tenant Visiting */}
          <View style={styles.pmFeatureCard}>
            <View style={styles.pmFeatureIconBox}>
              <Users size={20} color="#111827" strokeWidth={2} />
            </View>
            <View style={styles.pmFeatureTextCol}>
              <Text style={styles.pmFeatureTitle}>Tenant Visiting</Text>
              <Text style={styles.pmFeatureSubtitle}>
                Scheduled property visits and tenant coordination
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Sticky Bottom Bar */}
        <View style={styles.pmStickyBottomBar}>
          <TouchableOpacity
            style={styles.pmEntireDetailsBtn}
            onPress={() => setViewMode('propertyDetails')}
            activeOpacity={0.88}
          >
            <Text style={styles.pmEntireDetailsBtnText}>Entire Details</Text>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 2. PROPERTY DETAILS SCREEN matching media_1794718861399_c7dc4991.png
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (viewMode === 'propertyDetails') {
    return (
      <SafeAreaView style={styles.container}>
        {/* Top Header */}
        <View style={styles.pmCustomHeader}>
          <TouchableOpacity
            onPress={() => setViewMode('overview')}
            style={styles.pmBackCircleBtn}
            activeOpacity={0.8}
          >
            <ChevronLeft size={22} color="#111827" strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.pmHeaderTitleCol}>
            <Text style={styles.pmCustomHeaderTitle}>Property Management</Text>
            <Text style={styles.pmCustomHeaderSubtitle}>Reliable care for your property</Text>
          </View>
        </View>

        <ScrollView
          style={styles.pmScrollArea}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Heading */}
          <Text style={styles.formMainHeading}>Tell us about your property</Text>
          <Text style={styles.formSubNotice}>
            This helps us prepare the right management plan.
          </Text>

          {/* Property Type Grid (2x2) */}
          <Text style={styles.fieldSectionLabel}>Property type</Text>
          <View style={styles.propertyTypeGrid}>
            {/* 1. Apartment */}
            <TouchableOpacity
              style={[
                styles.typeSelectCard,
                selectedPropertyType === 'Apartment' && styles.typeSelectCardActive,
              ]}
              onPress={() => setSelectedPropertyType('Apartment')}
              activeOpacity={0.8}
            >
              <House
                size={18}
                color={selectedPropertyType === 'Apartment' ? '#111827' : '#4B5563'}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.typeSelectCardText,
                  selectedPropertyType === 'Apartment' && styles.typeSelectCardTextActive,
                ]}
              >
                Apartment
              </Text>
            </TouchableOpacity>

            {/* 2. Villa */}
            <TouchableOpacity
              style={[
                styles.typeSelectCard,
                selectedPropertyType === 'Villa' && styles.typeSelectCardActive,
              ]}
              onPress={() => setSelectedPropertyType('Villa')}
              activeOpacity={0.8}
            >
              <House
                size={18}
                color={selectedPropertyType === 'Villa' ? '#111827' : '#4B5563'}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.typeSelectCardText,
                  selectedPropertyType === 'Villa' && styles.typeSelectCardTextActive,
                ]}
              >
                Villa
              </Text>
            </TouchableOpacity>

            {/* 3. Independent House */}
            <TouchableOpacity
              style={[
                styles.typeSelectCard,
                selectedPropertyType === 'Independent House' && styles.typeSelectCardActive,
              ]}
              onPress={() => setSelectedPropertyType('Independent House')}
              activeOpacity={0.8}
            >
              <House
                size={18}
                color={selectedPropertyType === 'Independent House' ? '#111827' : '#4B5563'}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.typeSelectCardText,
                  selectedPropertyType === 'Independent House' && styles.typeSelectCardTextActive,
                ]}
              >
                Independent House
              </Text>
            </TouchableOpacity>

            {/* 4. Commercial */}
            <TouchableOpacity
              style={[
                styles.typeSelectCard,
                selectedPropertyType === 'Commercial' && styles.typeSelectCardActive,
              ]}
              onPress={() => setSelectedPropertyType('Commercial')}
              activeOpacity={0.8}
            >
              <Building
                size={18}
                color={selectedPropertyType === 'Commercial' ? '#111827' : '#4B5563'}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.typeSelectCardText,
                  selectedPropertyType === 'Commercial' && styles.typeSelectCardTextActive,
                ]}
              >
                Commercial
              </Text>
            </TouchableOpacity>
          </View>

          {/* Property Locality */}
          <Text style={styles.fieldSectionLabel}>Property Locality</Text>
          <TextInput
            style={styles.whiteInputBox}
            placeholder="Area or locality"
            placeholderTextColor="#9CA3AF"
            value={locality}
            onChangeText={setLocality}
          />

          {/* Pincode & City Row */}
          <View style={styles.rowTwoCols}>
            <View style={styles.colHalfLeft}>
              <Text style={styles.fieldSectionLabel}>Pincode</Text>
              <TextInput
                style={styles.whiteInputBox}
                placeholder="6 digits"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
                maxLength={6}
                value={pincode}
                onChangeText={setPincode}
              />
            </View>
            <View style={styles.colHalfRight}>
              <Text style={styles.fieldSectionLabel}>City</Text>
              <TextInput
                style={styles.whiteInputBox}
                placeholder="City"
                placeholderTextColor="#9CA3AF"
                value={city}
                onChangeText={setCity}
              />
            </View>
          </View>

          {/* State */}
          <Text style={styles.fieldSectionLabel}>State</Text>
          <TextInput
            style={styles.whiteInputBox}
            placeholder="State"
            placeholderTextColor="#9CA3AF"
            value={stateName}
            onChangeText={setStateName}
          />

          {/* Property Photos */}
          <View style={styles.photosHeaderRow}>
            <View>
              <Text style={styles.fieldSectionLabelNoMargin}>Property Photos</Text>
              <Text style={styles.photosSubHelpText}>
                Upload high-res interior & exterior images
              </Text>
            </View>
            <View style={styles.photosCountBadge}>
              <Text style={styles.photosCountBadgeText}>{photos.length}/10 added</Text>
            </View>
          </View>

          {/* Upload Dashed Container */}
          <TouchableOpacity
            style={styles.uploadPhotosDashedContainer}
            onPress={handleUploadPhoto}
            activeOpacity={0.78}
            disabled={isUploadingPhoto}
          >
            {Platform.OS === 'web' && (
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0,
                  cursor: 'pointer',
                  zIndex: 10,
                }}
                onChange={handleFileInputChange}
              />
            )}
            {isUploadingPhoto ? (
              <ActivityIndicator size="small" color="#111827" />
            ) : (
              <View style={styles.uploadPlusCircleBtn}>
                <Plus size={22} color="#111827" strokeWidth={2.4} />
              </View>
            )}
            <Text style={styles.uploadPhotosBtnTitle}>
              {isUploadingPhoto ? 'Uploading photos...' : 'Tap to upload photos'}
            </Text>
          </TouchableOpacity>

          {/* Uploaded Thumbnails Preview */}
          {photos.length > 0 && (
            <View style={styles.uploadedPhotosThumbRow}>
              {photos.map((uri, idx) => (
                <View key={idx} style={styles.uploadedThumbWrap}>
                  {Platform.OS === 'web' ? (
                    <img
                      src={uri}
                      alt={`Property photo ${idx + 1}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                        borderRadius: 12,
                      }}
                    />
                  ) : (
                    <RNImage source={{ uri }} style={styles.uploadedThumbImg} resizeMode="cover" />
                  )}
                  <TouchableOpacity
                    style={styles.uploadedThumbDeleteBtn}
                    onPress={() => handleRemovePhoto(idx)}
                    activeOpacity={0.8}
                  >
                    <X size={12} color="#FFFFFF" strokeWidth={3} />
                  </TouchableOpacity>
                  {idx === 0 && (
                    <View style={styles.photoCoverBadgeSmall}>
                      <Text style={styles.photoCoverBadgeSmallText}>Cover</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Sticky Bottom Bar */}
        <View style={styles.pmStickyBottomBar}>
          <TouchableOpacity
            style={styles.formContinueBtn}
            onPress={() => setViewMode('ownerDetails')}
            activeOpacity={0.88}
          >
            <Text style={styles.formContinueBtnText}>Continue</Text>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 3. OWNER DETAILS SCREEN matching media_1794719216048_d193d2f7.jpg
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (viewMode === 'ownerDetails') {
    return (
      <SafeAreaView style={styles.container}>
        {/* Top Header */}
        <View style={styles.pmCustomHeader}>
          <TouchableOpacity
            onPress={() => setViewMode('propertyDetails')}
            style={styles.pmBackCircleBtn}
            activeOpacity={0.8}
          >
            <ChevronLeft size={22} color="#111827" strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.pmHeaderTitleCol}>
            <Text style={styles.pmCustomHeaderTitle}>Property Management</Text>
            <Text style={styles.pmCustomHeaderSubtitle}>Reliable care for your property</Text>
          </View>
        </View>

        <ScrollView
          style={styles.pmScrollArea}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Heading */}
          <Text style={styles.formMainHeading}>Tell us about your details</Text>
          <Text style={styles.formSubNotice}>This helps us to contact you</Text>

          {/* 1. Full name */}
          <Text style={styles.fieldSectionLabel}>Full name</Text>
          <TextInput
            style={styles.whiteInputBox}
            placeholder="As per ID proof"
            placeholderTextColor="#9CA3AF"
            value={ownerName}
            onChangeText={setOwnerName}
          />

          {/* 2. Phone number */}
          <Text style={styles.fieldSectionLabel}>Phone number</Text>
          <TextInput
            style={styles.whiteInputBox}
            placeholder="+91 10-digit number"
            placeholderTextColor="#9CA3AF"
            keyboardType="phone-pad"
            maxLength={15}
            value={ownerPhone}
            onChangeText={setOwnerPhone}
          />

          {/* 3. Email address */}
          <Text style={styles.fieldSectionLabel}>Email address</Text>
          <TextInput
            style={styles.whiteInputBox}
            placeholder="name@email.com"
            placeholderTextColor="#9CA3AF"
            keyboardType="email-address"
            autoCapitalize="none"
            value={ownerEmail}
            onChangeText={setOwnerEmail}
          />

          {/* Yellow Notice Banner */}
          <View style={styles.ownerNoticeYellowBanner}>
            <Clock size={16} color="#92400E" strokeWidth={2} style={{ marginTop: 2 }} />
            <Text style={styles.ownerNoticeYellowText}>
              Agreement updates will be sent to this phone number and email.
            </Text>
          </View>
        </ScrollView>

        {/* Sticky Bottom Bar */}
        <View style={styles.pmStickyBottomBar}>
          <TouchableOpacity
            style={styles.formContinueBtn}
            onPress={() => setViewMode('chooseSupport')}
            activeOpacity={0.88}
          >
            <Text style={styles.formContinueBtnText}>Continue</Text>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isTenantVisitingSelected = selectedServices.includes('tenant_visiting');
  const hasOtherServicesSelected = selectedServices.some((s) => s !== 'tenant_visiting');

  const toggleService = (id: string) => {
    if (id === 'tenant_visiting') {
      if (selectedServices.includes('tenant_visiting')) {
        setSelectedServices([]);
      } else {
        setSelectedServices(['tenant_visiting']);
        setFullSupportExpanded(false);
      }
      return;
    }
    const withoutTenantGuide = selectedServices.filter((s) => s !== 'tenant_visiting');
    if (withoutTenantGuide.includes(id)) {
      setSelectedServices(withoutTenantGuide.filter((s) => s !== id));
    } else {
      setSelectedServices([...withoutTenantGuide, id]);
    }
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 4. CHOOSE YOUR SUPPORT SCREEN matching media_1794719376507_01a04837.jpg
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (viewMode === 'chooseSupport') {
    return (
      <SafeAreaView style={styles.container}>
        {/* Top Header */}
        <View style={styles.pmCustomHeader}>
          <TouchableOpacity
            onPress={() => setViewMode('ownerDetails')}
            style={styles.pmBackCircleBtn}
            activeOpacity={0.8}
          >
            <ChevronLeft size={22} color="#111827" strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.pmHeaderTitleCol}>
            <Text style={styles.pmCustomHeaderTitle}>Property Management</Text>
            <Text style={styles.pmCustomHeaderSubtitle}>Reliable care for your property</Text>
          </View>
        </View>

        <ScrollView
          style={styles.pmScrollArea}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Heading */}
          <Text style={styles.formMainHeading}>Choose your support</Text>
          <Text style={styles.formSubNotice}>
            Select Full Support or Visit Guide for your property.
          </Text>

          {/* 1. Full Support Card (Expandable) */}
          <TouchableOpacity
            style={[
              styles.serviceChoiceCard,
              fullSupportExpanded && { borderColor: '#0F172A', borderWidth: 1.5 },
            ]}
            activeOpacity={0.85}
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setFullSupportExpanded((prev) => !prev);
            }}
          >
            <View style={styles.serviceChoiceIconBox}>
              <Wrench size={20} color="#0F172A" strokeWidth={2} />
            </View>
            <View style={styles.serviceChoiceTextCol}>
              <Text style={styles.serviceChoiceTitle}>Full Support</Text>
              <Text style={styles.serviceChoiceSubtitle}>
                Tenant Management, Rent Collection, Maintenance, Agreements & Payment Tracking
              </Text>
            </View>
          </TouchableOpacity>

          {fullSupportExpanded && (
            <View style={{ paddingLeft: 10, gap: 6, marginBottom: 8 }}>
              {[
                { key: 'tenantManagement', label: 'Tenant Management', sub: 'Screening, move-in and support' },
                { key: 'rentCollection', label: 'Rent Collection', sub: 'On-time rent and statements' },
                { key: 'maintenance', label: 'Property Maintenance', sub: 'Verified repair professionals' },
                { key: 'agreementManagement', label: 'Agreement Management', sub: 'Digital & e-stamp agreements' },
                { key: 'paymentTracking', label: 'Payment Tracking', sub: 'Real-time rent & payout ledger' },
              ].map((svc) => {
                const isSelected = selectedServices.includes(svc.key);
                return (
                  <TouchableOpacity
                    key={svc.key}
                    onPress={() => toggleService(svc.key)}
                    activeOpacity={0.85}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: 14,
                      padding: 12,
                      borderWidth: isSelected ? 1.5 : 1,
                      borderColor: isSelected ? '#0F172A' : '#E2E8F0',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: '#0F172A' }}>{svc.label}</Text>
                      <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>{svc.sub}</Text>
                    </View>
                    <CheckCircle2
                      size={18}
                      color={isSelected ? '#0F172A' : '#CBD5E1'}
                      strokeWidth={2}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* 6. Tenant Visiting Guide */}
          <TouchableOpacity
            style={[
              styles.serviceChoiceCard,
              selectedServices.includes('tenant_visiting') && styles.serviceChoiceCardActive,
            ]}
            onPress={() => toggleService('tenant_visiting')}
            activeOpacity={0.85}
          >
            <View
              style={[
                styles.serviceChoiceIconBox,
                selectedServices.includes('tenant_visiting') && styles.serviceChoiceIconBoxActive,
              ]}
            >
              <Users
                size={20}
                color={selectedServices.includes('tenant_visiting') ? '#FFFFFF' : '#111827'}
                strokeWidth={2}
              />
            </View>
            <View style={styles.serviceChoiceTextCol}>
              <Text style={styles.serviceChoiceTitle}>Tenant Visiting Guide</Text>
              <Text style={styles.serviceChoiceSubtitle}>
                Scheduled property visits & tenant coordination
              </Text>
            </View>
            <CheckCircle2
              size={20}
              color={selectedServices.includes('tenant_visiting') ? '#111827' : '#E5E7EB'}
              strokeWidth={selectedServices.includes('tenant_visiting') ? 2.2 : 1.5}
            />
          </TouchableOpacity>
        </ScrollView>

        {/* Sticky Bottom Bar */}
        <View style={styles.pmStickyBottomBar}>
          <TouchableOpacity
            style={styles.formContinueBtn}
            onPress={async () => {
              if (selectedServices.includes('tenant_visiting')) {
                try {
                  const access = await api.propertyManagement.checkTenantVisitingAccess();
                  if (access?.paid) {
                    setViewMode('reviewRequest');
                    return;
                  }
                } catch { }
                setShowTenantVisitingPayment(true);
                return;
              }
              setViewMode('reviewRequest');
            }}
            activeOpacity={0.88}
          >
            <Text style={styles.formContinueBtnText}>Continue</Text>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <PaymentGatewayModal
          visible={showTenantVisitingPayment}
          onClose={() => setShowTenantVisitingPayment(false)}
          amount={2499}
          purpose="tenant_visiting_guide"
          customerName={ownerName}
          customerPhone={ownerPhone}
          onSuccess={() => {
            setShowTenantVisitingPayment(false);
            setViewMode('tracking');
          }}
        />
      </SafeAreaView>
    );
  }


  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (viewMode === 'tracking') {
    const refId = `TVG-${Date.now().toString(36).toUpperCase()}`;
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 }}>
          <TouchableOpacity
            style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0' }}
            onPress={() => setViewMode('overview')}
            activeOpacity={0.7}
          >
            <ChevronLeft size={20} color="#111827" strokeWidth={2.2} />
          </TouchableOpacity>
          <View>
            <Text style={{ fontSize: 17, fontWeight: '500', color: '#0F172A', fontFamily: 'Poppins_500Medium' }}>Property Management</Text>
            <Text style={{ fontSize: 12, color: '#64748B', fontFamily: 'Poppins_400Regular' }}>Reliable care for your property</Text>
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 14 }}>
          <View
            style={{
              backgroundColor: '#FEFCE8',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#FEF08A',
            }}
          >
            <Clock size={22} color="#854D0E" strokeWidth={2} />
            <Text style={{ fontSize: 17, fontWeight: '500', color: '#0F172A', marginTop: 10, fontFamily: 'Poppins_500Medium' }}>
              Awaiting guide assignment
            </Text>
            <Text style={{ fontSize: 13, color: '#475569', marginTop: 4, lineHeight: 19, fontFamily: 'Poppins_400Regular' }}>
              Your request is saved. No local guide is assigned yet.
            </Text>
          </View>

          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '500', color: '#0F172A', fontFamily: 'Poppins_500Medium' }}>
              Rental property
            </Text>
            <Text style={{ fontSize: 13, color: '#475569', fontFamily: 'Poppins_400Regular' }}>
              {locality || 'Property address'}
            </Text>
            <Text style={{ fontSize: 13, color: '#475569', fontFamily: 'Poppins_400Regular' }}>
              {city || 'City'}
            </Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4, fontFamily: 'Poppins_400Regular' }}>
              Reference: {refId}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setViewMode('overview')}
            activeOpacity={0.88}
            style={{
              backgroundColor: '#0F172A',
              borderRadius: 12,
              paddingVertical: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '500', fontFamily: 'Poppins_500Medium' }}>
              Back to Property Management
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // 5. REVIEW YOUR REQUEST SCREEN matching media_1794719625934_98800e83.jpg
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const displayPropertyType = selectedPropertyType === 'Commercial' ? 'Commercial property' : 'Residential property';
  const displayCity = city || 'Hyderabad';
  const displayServicesCount = `${selectedServices.length} selected`;

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.pmCustomHeader}>
        <TouchableOpacity
          onPress={() => setViewMode('chooseSupport')}
          style={styles.pmBackCircleBtn}
          activeOpacity={0.8}
        >
          <ChevronLeft size={22} color="#111827" strokeWidth={2.2} />
        </TouchableOpacity>
        <View style={styles.pmHeaderTitleCol}>
          <Text style={styles.pmCustomHeaderTitle}>Property Management</Text>
          <Text style={styles.pmCustomHeaderSubtitle}>Reliable care for your property</Text>
        </View>
      </View>

      <ScrollView
        style={styles.pmScrollArea}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Heading */}
        <Text style={styles.formMainHeading}>Review your request</Text>
        <Text style={styles.formSubNotice}>
          A manager will confirm pricing after a quick property check.
        </Text>

        {/* White Card: Photo Grid Mosaic & Summary */}
        <View style={styles.reviewSummaryCard}>
          {/* Photo Mosaic */}
          <View style={styles.mosaicContainer}>
            {/* Big Left Image */}
            <View style={styles.mosaicLeftCol}>
              <RNImage
                source={{
                  uri: photos[0] || 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&q=80',
                }}
                style={styles.mosaicBigImage}
              />
              <View style={styles.mosaicCountPill}>
                <Text style={styles.mosaicCountPillText}>1 / 4</Text>
              </View>
            </View>

            {/* Right 3 Stacked Images */}
            <View style={styles.mosaicRightCol}>
              <RNImage
                source={{
                  uri: photos[1] || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=400&q=80',
                }}
                style={styles.mosaicSmallImage}
              />
              <RNImage
                source={{
                  uri: photos[2] || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=400&q=80',
                }}
                style={styles.mosaicSmallImage}
              />
              <View style={styles.mosaicOverlayWrap}>
                <RNImage
                  source={{
                    uri: photos[3] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=400&q=80',
                  }}
                  style={styles.mosaicSmallImage}
                />
                <View style={styles.mosaicDarkOverlay}>
                  <Text style={styles.mosaicOverlayText}>+1</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Key-Value Summary Rows */}
          <View style={[styles.reviewRow, { marginTop: 14 }]}>
            <Text style={styles.reviewRowKey}>Property</Text>
            <Text style={styles.reviewRowVal}>{displayPropertyType}</Text>
          </View>
          <View style={styles.reviewRow}>
            <Text style={styles.reviewRowKey}>City</Text>
            <Text style={styles.reviewRowVal}>{displayCity}</Text>
          </View>
          {selectedServices.includes('tenant_visiting') ? (
            <View style={[styles.reviewRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.reviewRowKey}>Consultation Fee</Text>
              <Text style={styles.reviewRowVal}>₹2,499</Text>
            </View>
          ) : (
            <>
              <View style={styles.reviewRow}>
                <Text style={styles.reviewRowKey}>Services</Text>
                <Text style={styles.reviewRowVal}>{displayServicesCount}</Text>
              </View>
              <View style={[styles.reviewRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.reviewRowKey}>Consultation</Text>
                <Text style={styles.reviewRowVal}>Free</Text>
              </View>
            </>
          )}
        </View>

        {/* Notice Card: No advance payment is required */}
        <View style={styles.reviewNoticeCard}>
          <ShieldCheck size={20} color="#111827" strokeWidth={2} />
          <Text style={styles.reviewNoticeText}>
            No advance payment is required. Your plan starts only after you approve the final scope.
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.pmStickyBottomBar}>
        <TouchableOpacity
          style={styles.requestCallBtn}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.88}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.requestCallBtnText}>
                {selectedServices.includes('tenant_visiting') ? 'Request Local Guide' : 'Request a Call'}
              </Text>
              <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

}

const styles = StyleSheet.create({

  successScreenContainer: {
    flex: 1,
    backgroundColor: '#F7F7F5',
    justifyContent: 'center',
  },
  successScreenContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  successIconBadgeCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EDF2E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successScreenTitle: {
    fontSize: 23,
    fontWeight: '500',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  successScreenSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 12,
    marginBottom: 32,
  },
  successInfoCardWhite: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EAEAE7',
    padding: 20,
    marginBottom: 32,
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  successInfoCardRow: {
    paddingVertical: 2,
  },
  successInfoCardLabel: {
    fontSize: 12.5,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  successInfoCardValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  successInfoCardDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  successBackBlackBtn: {
    backgroundColor: '#111111',
    borderRadius: 9999,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  successBackBlackBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },


  reviewSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EAEAE7',
    padding: 14,
    marginBottom: 16,
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  mosaicContainer: {
    flexDirection: 'row',
    height: 180,
    gap: 8,
    borderRadius: 16,
    overflow: 'hidden',
  },
  mosaicLeftCol: {
    flex: 1.8,
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
  },
  mosaicBigImage: {
    width: '100%',
    height: '100%',
  },
  mosaicCountPill: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  mosaicCountPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '500',
  },
  mosaicRightCol: {
    flex: 1,
    gap: 6,
  },
  mosaicSmallImage: {
    width: '100%',
    flex: 1,
    borderRadius: 10,
  },
  mosaicOverlayWrap: {
    flex: 1,
    position: 'relative',
    borderRadius: 10,
    overflow: 'hidden',
  },
  mosaicDarkOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mosaicOverlayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  reviewRowKey: {
    fontSize: 13.5,
    color: '#6B7280',
  },
  reviewRowVal: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  reviewNoticeCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  reviewNoticeText: {
    fontSize: 12.5,
    color: '#4B5563',
    lineHeight: 18,
    flex: 1,
  },
  requestCallBtn: {
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  requestCallBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },


  serviceChoiceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  serviceChoiceCardActive: {
    borderColor: '#111827',
  },
  serviceChoiceIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceChoiceIconBoxActive: {
    backgroundColor: '#000000',
  },
  serviceChoiceTextCol: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  serviceChoiceTitle: {
    fontSize: 14.5,
    fontWeight: '500',
    color: '#111827',
  },
  serviceChoiceSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },


  ownerNoticeYellowBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  ownerNoticeYellowText: {
    fontSize: 12.5,
    color: '#92400E',
    lineHeight: 17,
    flex: 1,
  },

  container: {
    flex: 1,
    backgroundColor: '#F7F7F5',
  },
  pmCustomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: '#F7F7F5',
  },
  pmBackCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAEAE7',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#20180C',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  pmHeaderTitleCol: {
    marginLeft: 14,
  },
  pmCustomHeaderTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111111',
  },
  pmCustomHeaderSubtitle: {
    fontSize: 12,
    color: '#737373',
    marginTop: 2,
  },
  pmScrollArea: {
    flex: 1,
    backgroundColor: '#F7F7F5',
  },
  pmHeroCardContainer: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    height: 220,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  pmHeroCardImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  pmHeroDarkOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10, 15, 25, 0.65)',
  },
  pmHeroContentWrap: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  pmHeroShieldBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pmHeroMainTitle: {
    fontSize: 22,
    fontWeight: '500',
    color: '#FFFFFF',
    lineHeight: 28,
  },
  pmHeroSubtitle: {
    fontSize: 12.5,
    color: '#D1D5DB',
    lineHeight: 17,
  },
  pmSectionHeading: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    marginHorizontal: 16,
    marginTop: 18,
    marginBottom: 12,
  },
  pmFeatureCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  pmFeatureIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pmFeatureTextCol: {
    flex: 1,
    marginLeft: 14,
  },
  pmFeatureTitle: {
    fontSize: 14.5,
    fontWeight: '500',
    color: '#111827',
  },
  pmFeatureSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 3,
  },
  pmStickyBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ECEEF5',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
  },
  pmEntireDetailsBtn: {
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  pmEntireDetailsBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  // Form Screen Styles
  formMainHeading: {
    fontSize: 22,
    fontWeight: '500',
    color: '#111827',
    marginTop: 12,
  },
  formSubNotice: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 18,
  },
  fieldSectionLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
    marginTop: 14,
  },
  fieldSectionLabelNoMargin: {
    fontSize: 13,
    color: '#6B7280',
  },
  propertyTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  typeSelectCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  typeSelectCardActive: {
    borderColor: '#111827',
    backgroundColor: '#FFFFFF',
  },
  typeSelectCardText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#4B5563',
  },
  typeSelectCardTextActive: {
    fontWeight: '500',
    color: '#111827',
  },
  whiteInputBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 12,
  },
  colHalfLeft: {
    flex: 1,
  },
  colHalfRight: {
    flex: 1,
  },
  photosHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 10,
  },
  photosSubHelpText: {
    fontSize: 11.5,
    color: '#9CA3AF',
    marginTop: 2,
  },
  photosCountBadge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  photosCountBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#111827',
  },
  uploadPhotosDashedContainer: {
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    paddingVertical: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadPlusCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadPhotosBtnTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginTop: 10,
  },
  uploadedPhotosThumbRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  uploadedThumbWrap: {
    position: 'relative',
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
  },
  uploadedThumbImg: {
    width: '100%',
    height: '100%',
  },
  uploadedThumbDeleteBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  photoCoverBadgeSmall: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: '#000000',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    zIndex: 5,
  },
  photoCoverBadgeSmallText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '500',
  },
  formContinueBtn: {
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  formContinueBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  // Success Workflow Styles
  successScroll: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  successIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 6,
  },
  successSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  statusTimelineCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  timelineHeading: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 14,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  timelineDotActive: {
    backgroundColor: '#16A34A',
  },
  timelineConnector: {
    width: 2,
    height: 18,
    backgroundColor: '#E5E7EB',
    marginLeft: 10,
    marginVertical: 2,
  },
  timelineTextCol: {
    flex: 1,
  },
  timelineStepTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  timelineStepDesc: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  returnHomeBtn: {
    backgroundColor: '#000000',
    borderRadius: 14,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  returnHomeBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '500',
  },
});
