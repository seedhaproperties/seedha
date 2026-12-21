import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Platform, Animated, Easing, BackHandler, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Poppins_400Regular, Poppins_500Medium } from '@expo-google-fonts/poppins';
import { AppProvider, useApp, BYPASS_AUTH_FOR_DEV } from './context/AppContext';
import { fcmService } from './services/fcmService';
import MyServicesScreen from './screens/profile/MyServicesScreen';
import SubscriptionPassScreen from './screens/services/SubscriptionPassScreen';
import { BottomNav } from './components';
import {
  SplashScreen,
  LandingScreen,
  OnboardingScreen,
  MobileLoginScreen,
  OTPScreen,
  ProfileSetupScreen,
  PropertyIntentScreen,
  LocationPermissionScreen,
  AuthSuccessScreen,
} from './screens/auth';
import {
  HomeScreen,
  SearchScreen,
  FiltersScreen,
} from './screens/home';
import {
  BuyPropertiesScreen,
  RentHomesScreen,
  CommercialSpacesScreen,
  FlatmatesScreen,
  PropertyListingScreen,
  PropertyDetailScreen,
  PostPropertyScreen,
  BookVisitScreen,
  CompareScreen,
  ChatScreen,
} from './screens/properties';
import {
  HomeLoanScreen,
  RentalAgreementScreen,
  PropertyManagementScreen,
  OwnerVerificationScreen,
} from './screens/services';
import {
  ProfileScreen,
  PersonalInformationScreen,
  MyPropertiesScreen,
  MyActivityScreen,
  SavedPropertiesScreen,
  PaymentsScreen,
  MyDocumentsScreen,
  NotificationsScreen,
  HelpSupportScreen,
  AccountSettingsScreen,
  PrivacySecurityScreen,
} from './screens/profile';
import {
  AdminLoginScreen,
  AdminDashboardScreen,
  AdminReviewScreen,
  AdminPortalScreen,
} from './screens/admin';

import colors from './theme/colors';

const TAB_SCREENS = new Set(['home', 'explore', 'myActivity', 'payments', 'profile', 'landing']);
const AUTH_SCREENS = new Set([
  'splash', 'onboarding', 'login', 'signup', 'otp',
  'profileSetup', 'propertyIntent', 'locationPermission', 'authSuccess',
]);

function ScreenRouter() {
  const { currentScreen } = useApp();
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (currentScreen.name === 'splash') {
      fadeAnim.setValue(1);
      slideAnim.setValue(0);
      return;
    }
    fadeAnim.setValue(0.88);
    slideAnim.setValue(6);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [currentScreen.name]);

  const renderScreen = () => {
    switch (currentScreen.name) {
      case 'splash': return <SplashScreen />;
      // Auth flow (held when BYPASS_AUTH_FOR_DEV is enabled)
      case 'onboarding': return BYPASS_AUTH_FOR_DEV ? <LandingScreen /> : <OnboardingScreen />;
      case 'login': return BYPASS_AUTH_FOR_DEV ? <LandingScreen /> : <MobileLoginScreen />;
      case 'mobileLogin': return BYPASS_AUTH_FOR_DEV ? <LandingScreen /> : <MobileLoginScreen />;
      case 'signup': return BYPASS_AUTH_FOR_DEV ? <LandingScreen /> : <MobileLoginScreen />;
      case 'otp': return BYPASS_AUTH_FOR_DEV ? <LandingScreen /> : <OTPScreen />;
      case 'profileSetup': return <ProfileSetupScreen />;
      case 'propertyIntent': return <PropertyIntentScreen />;
      case 'locationPermission': return <LocationPermissionScreen />;
      case 'authSuccess': return <AuthSuccessScreen />;
      // Main app: Home displays LandingScreen, Explore displays HomeScreen (Buy, Rent, Featured Properties)
      case 'landing': return <LandingScreen />;
      case 'home': return <LandingScreen />;
      case 'explore': return <HomeScreen />;
      case 'myProperty':
      case 'myProperties': return <MyPropertiesScreen />;
      case 'myServices': return <MyServicesScreen />;
      case 'subscriptionPass': return <SubscriptionPassScreen />;
      case 'payments': return <PaymentsScreen />;
      case 'profile': return <ProfileScreen />;
      case 'personalInformation': return <PersonalInformationScreen />;
      case 'myDocuments': return <MyDocumentsScreen />;
      case 'helpSupport': return <HelpSupportScreen />;
      case 'accountSettings': return <AccountSettingsScreen />;
      case 'privacySecurity': return <PrivacySecurityScreen />;
      case 'propertyListing': return <PropertyListingScreen />;
      case 'propertyDetail': return <PropertyDetailScreen />;
      case 'bookVisit': return <BookVisitScreen />;
      case 'chat': return <ChatScreen />;
      case 'homeLoan': return <HomeLoanScreen />;
      case 'rentalAgreement': return <RentalAgreementScreen />;
      case 'propertyManagement': return <PropertyManagementScreen />;
      case 'ownerVerification': return <OwnerVerificationScreen />;
      case 'notifications': return <NotificationsScreen />;
      case 'postProperty': return <PostPropertyScreen />;
      case 'filters': return <FiltersScreen />;
      case 'search': return <SearchScreen />;
      case 'adminPortal': return <AdminPortalScreen />;
      case 'savedProperties': return <SavedPropertiesScreen />;
      case 'myActivity': return <MyActivityScreen />;
      case 'compare': return <CompareScreen />;
      case 'buyProperties': return <BuyPropertiesScreen />;
      case 'rentHomes': return <RentHomesScreen />;
      case 'commercialSpaces': return <CommercialSpacesScreen />;
      case 'pgHostels': return <RentHomesScreen />;
      case 'flatmates': return <FlatmatesScreen />;
      // Admin Operations Flow
      case 'adminLogin': return <AdminLoginScreen />;
      case 'adminDashboard': return <AdminDashboardScreen />;
      case 'adminReview': return <AdminReviewScreen />;
      default: return <HomeScreen />;
    }
  };

  const showBottomNav = TAB_SCREENS.has(currentScreen.name);

  return (
    <View style={styles.routerContainer}>
      <Animated.View
        style={[
          styles.screenContainer,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        {renderScreen()}
      </Animated.View>
      {showBottomNav && <BottomNav />}
    </View>
  );
}

function MainAppShell() {
  const { currentScreen, pop, push, user } = useApp();
  const isDarkScreen =
    currentScreen.name === 'splash' ||
    currentScreen.name === 'onboarding' ||
    currentScreen.name === 'chat';

  // Global Android hardware Back button & gesture Back handling
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const onBackPress = () => {
      if (currentScreen.name !== 'home' && currentScreen.name !== 'landing') {
        pop();
        return true;
      }
      Alert.alert(
        'Exit App',
        'Are you sure you want to exit?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Exit', style: 'destructive', onPress: () => BackHandler.exitApp() },
        ],
        { cancelable: true }
      );
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [currentScreen.name, pop]);

  // Ensure crisp input styling on web without default browser focus rings inside custom containers
  React.useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const styleId = 'seedha-web-input-reset';
    if (!document.getElementById('seedha-poppins-font')) {
      const link = document.createElement('link');
      link.id = 'seedha-poppins-font';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500';
      document.head.appendChild(link);
    }
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      body, html, #root, input, textarea, select, button, div, span {
        font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      }
      html, body, #root {
        overscroll-behavior-y: contain;
      }
      * {
        -webkit-overflow-scrolling: touch;
      }
      input, textarea, select {
        outline: none !important;
        box-shadow: none !important;
        -webkit-appearance: none;
      }
      input:focus, textarea:focus, select:focus,
      input:focus-visible, textarea:focus-visible, select:focus-visible {
        outline: none !important;
        box-shadow: none !important;
      }
      input:-webkit-autofill,
      input:-webkit-autofill:hover,
      input:-webkit-autofill:focus,
      input:-webkit-autofill:active {
        -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
        box-shadow: 0 0 0 1000px #ffffff inset !important;
        -webkit-text-fill-color: #111827 !important;
        transition: background-color 5000s ease-in-out 0s;
      }
    `;
    document.head.appendChild(style);
  }, []);

  // Initialize Firebase Cloud Messaging listeners & register device push token
  React.useEffect(() => {
    // Register FCM device token with backend
    fcmService.registerDeviceToken(user?.id);

    // Setup foreground, background-tap and cold-start push notification listeners
    const unsubscribe = fcmService.setupNotificationListeners((screenName, data) => {
      if (screenName) {
        push({ name: screenName as any, params: data });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [user?.id]);

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        isDarkScreen && { backgroundColor: '#0A0A14' },
      ]}
      edges={currentScreen.name === 'splash' ? [] : ['top', 'bottom', 'left', 'right']}
    >
      <StatusBar style={isDarkScreen ? 'light' : 'dark'} />
      <ScreenRouter />
    </SafeAreaView>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Poppins: Poppins_400Regular,
    Poppins_400Regular,
    Poppins_500Medium,
  });

  if (Platform.OS !== 'web' && !fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainAppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, width: '100%' } : {}),
  },
  routerContainer: {
    flex: 1,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, width: '100%' } : {}),
  },
  screenContainer: {
    flex: 1,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, width: '100%' } : {}),
  },
});
