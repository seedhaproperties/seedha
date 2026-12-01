import React, { Suspense, lazy } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp, BYPASS_AUTH_FOR_DEV } from './context/AppContext';
import { fcmService } from './services/fcmService';
import { BottomNav } from './components';
import SplashScreen from './screens/auth/SplashScreen';
import LandingScreen from './screens/auth/LandingScreen';
import HomeScreen from './screens/home/HomeScreen';

const OnboardingScreen = lazy(() => import('./screens/auth/OnboardingScreen'));
const MobileLoginScreen = lazy(() => import('./screens/auth/MobileLoginScreen'));
const OTPScreen = lazy(() => import('./screens/auth/OTPScreen'));
const ProfileSetupScreen = lazy(() => import('./screens/auth/ProfileSetupScreen'));
const PropertyIntentScreen = lazy(() => import('./screens/auth/PropertyIntentScreen'));
const LocationPermissionScreen = lazy(() => import('./screens/auth/LocationPermissionScreen'));
const AuthSuccessScreen = lazy(() => import('./screens/auth/AuthSuccessScreen'));

const SearchScreen = lazy(() => import('./screens/home/SearchScreen'));
const FiltersScreen = lazy(() => import('./screens/home/FiltersScreen'));

const BuyPropertiesScreen = lazy(() => import('./screens/properties/BuyPropertiesScreen'));
const RentHomesScreen = lazy(() => import('./screens/properties/RentHomesScreen'));
const CommercialSpacesScreen = lazy(() => import('./screens/properties/CommercialSpacesScreen'));
const FlatmatesScreen = lazy(() => import('./screens/properties/FlatmatesScreen'));
const PropertyListingScreen = lazy(() => import('./screens/properties/PropertyListingScreen'));
const PropertyDetailScreen = lazy(() => import('./screens/properties/PropertyDetailScreen'));
const PostPropertyScreen = lazy(() => import('./screens/properties/PostPropertyScreen'));
const BookVisitScreen = lazy(() => import('./screens/properties/BookVisitScreen'));
const CompareScreen = lazy(() => import('./screens/properties/CompareScreen'));
const ChatScreen = lazy(() => import('./screens/properties/ChatScreen'));

const HomeLoanScreen = lazy(() => import('./screens/services/HomeLoanScreen'));
const RentalAgreementScreen = lazy(() => import('./screens/services/RentalAgreementScreen'));
const PropertyManagementScreen = lazy(() => import('./screens/services/PropertyManagementScreen'));
const OwnerVerificationScreen = lazy(() => import('./screens/services/OwnerVerificationScreen'));

const ProfileScreen = lazy(() => import('./screens/profile/ProfileScreen'));
const PersonalInformationScreen = lazy(() => import('./screens/profile/PersonalInformationScreen'));
const MyPropertiesScreen = lazy(() => import('./screens/profile/MyPropertiesScreen'));
const MyActivityScreen = lazy(() => import('./screens/profile/MyActivityScreen'));
const SavedPropertiesScreen = lazy(() => import('./screens/profile/SavedPropertiesScreen'));
const PaymentsScreen = lazy(() => import('./screens/profile/PaymentsScreen'));
const MyDocumentsScreen = lazy(() => import('./screens/profile/MyDocumentsScreen'));
const NotificationsScreen = lazy(() => import('./screens/profile/NotificationsScreen'));
const HelpSupportScreen = lazy(() => import('./screens/profile/HelpSupportScreen'));
const AccountSettingsScreen = lazy(() => import('./screens/profile/AccountSettingsScreen'));
const PrivacySecurityScreen = lazy(() => import('./screens/profile/PrivacySecurityScreen'));

const AdminLoginScreen = lazy(() => import('./screens/admin/AdminLoginScreen'));
const AdminDashboardScreen = lazy(() => import('./screens/admin/AdminDashboardScreen'));
const AdminReviewScreen = lazy(() => import('./screens/admin/AdminReviewScreen'));
const AdminPortalScreen = lazy(() => import('./screens/admin/AdminPortalScreen'));

import colors from './theme/colors';

const TAB_SCREENS = new Set(['home', 'explore', 'payments', 'profile', 'landing']);
const AUTH_SCREENS = new Set([
  'splash', 'onboarding', 'login', 'signup', 'otp',
  'profileSetup', 'propertyIntent', 'locationPermission', 'authSuccess',
]);

function ScreenRouter() {
  const { currentScreen } = useApp();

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
      <View style={styles.screenContainer}>
        <Suspense
          fallback={
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC' }}>
              <ActivityIndicator size="small" color="#0F172A" />
            </View>
          }
        >
          {renderScreen()}
        </Suspense>
      </View>
      {showBottomNav && <BottomNav />}
    </View>
  );
}

function MainAppShell() {
  const { currentScreen, push, user } = useApp();
  const isDarkScreen =
    currentScreen.name === 'splash' ||
    currentScreen.name === 'onboarding' ||
    currentScreen.name === 'chat';

  // Ensure crisp input styling on web without default browser focus rings inside custom containers
  React.useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const styleId = 'seedha-web-input-reset';
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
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
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={isDarkScreen ? 'light' : 'dark'} />
      <ScreenRouter />
    </SafeAreaView>
  );
}

export default function App() {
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
