export type PropertyType = 'apartment' | 'villa' | 'house' | 'plot' | 'office' | 'shop' | 'warehouse' | 'coworking';
export type ListingType = 'buy' | 'rent' | 'commercial';

export interface Property {
  id: string;
  title: string;
  location: string;
  city: string;
  price: number;
  priceLabel: string;
  listingType: ListingType;
  propertyType: PropertyType;
  bedrooms: number;
  bathrooms: number;
  area: number;
  image: string;
  images: string[];
  verified: boolean;
  featured?: boolean;
  amenities: string[];
  description: string;
  ownerName: string;
  ownerAvatar: string;
  ownerPhone?: string;
  ownerType: 'owner' | 'builder' | 'agent';
  possessionDate?: string;
  furnishing: 'unfurnished' | 'semi-furnished' | 'fully-furnished';
  parking: boolean;
  deposit?: number;
  maintenance?: number;
  yearBuilt?: number;
  floor?: string;
  totalFloors?: number;
  facing?: string;
  tags?: string[];
}

export interface VisitSlot {
  date: string;
  time: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocation: string;
  propertyImage: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  from: 'user' | 'owner';
  time: string;
}

export type ScreenName =
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'mobileLogin'
  | 'otp'
  | 'signup'
  | 'profileSetup'
  | 'propertyIntent'
  | 'locationPermission'
  | 'authSuccess'
  | 'landing'
  | 'home'
  | 'explore'
  | 'myProperty'
  | 'payments'
  | 'profile'
  | 'propertyListing'
  | 'propertyDetail'
  | 'bookVisit'
  | 'visitConfirmation'
  | 'chat'
  | 'homeLoan'
  | 'rentalAgreement'
  | 'propertyManagement'
  | 'ownerVerification'
  | 'adminLogin'
  | 'adminDashboard'
  | 'adminReview'
  | 'notifications'
  | 'search'
  | 'filters'
  | 'postProperty'
  | 'compare'
  | 'savedProperties'
  | 'buyProperties'
  | 'myActivity'
  | 'myProperties'
  | 'personalInformation'
  | 'myDocuments'
  | 'helpSupport'
  | 'accountSettings'
  | 'privacySecurity'
<<<<<<< HEAD
  | 'buyProperties'
=======
>>>>>>> origin/feature/murali
  | 'rentHomes'
  | 'commercialSpaces'
  | 'pgHostels'
  | 'flatmates'
<<<<<<< HEAD
  | 'ownerVerification'
=======
>>>>>>> origin/feature/murali
  | 'adminPortal'
  | 'visitRating';

export type AdminCategory =
  | 'flat_building'
  | 'buy_sell'
  | 'rent'
  | 'commercial'
  | 'pg_hostel'
  | 'property_management'
  | 'home_loan'
  | 'rental_agreement'
  | 'rental_agreements'
  | 'owner_background';

export interface AdminItem {
  id: string;
  category: AdminCategory;
  title: string;
  subtitle?: string;
  submittedBy?: string;
  phone?: string;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  amount?: string;
  date: string;
  location: string;
  city?: string;
  status: string;
  stage: number;
  details: Record<string, any>;
  notes?: string;
  rejectionReason?: string;
}

export interface ScreenState {
  name: ScreenName;
  params?: Record<string, unknown>;
}

export interface FilterState {
  listingType: ListingType | 'all';
  budget: [number, number];
  bhk: number[];
  propertyTypes: PropertyType[];
  furnishing: string[];
  parking: boolean | null;
  verifiedOnly: boolean;
  areaMin: number;
  areaMax: number;
}

export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  city?: string;
  token?: string;
}

export interface UserProfile {
  name: string;
  phone: string;
  email?: string;
  city?: string;
  role?: UserRole;
}
