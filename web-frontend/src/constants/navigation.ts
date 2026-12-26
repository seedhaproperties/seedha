export interface NavLinkItem {
  label: string;
  href: string;
}

export const MAIN_NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Buy', href: '/buy' },
  { label: 'Rent', href: '/rent' },
  { label: 'Sharing Flat', href: '/flatmates' },
  { label: 'Commercial', href: '/commercial' },
  { label: 'Services', href: '/services' },
];

export const ROUTES = {
  home: '/',
  buy: '/buy',
  rent: '/rent',
  flatmates: '/flatmates',
  commercial: '/commercial',
  services: '/services',
  homeLoans: '/home-loans',
  rentalAgreement: '/rental-agreement',
  propertyManagement: '/property-management',
  visitGuide: '/visit-guide',
  verification: '/verification',
  postProperty: '/post-property',
  login: '/login',
  signup: '/signup',
  profile: '/profile',
  about: '/about',
  careers: '/careers',
  contact: '/contact',
  sampleProperty: '/property/sunridge-residences',
} as const;
