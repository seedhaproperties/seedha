import * as fs from 'fs';
import * as path from 'path';
import { UserRole, ListingTypeEnum, PropertyStatusEnum, SERVICEABLE_LOCALITIES } from './constants.js';

export interface PropertyRecord {
  id: string;
  title: string;
  description: string;
  listingType: ListingTypeEnum;
  propertyType: string;
  status: PropertyStatusEnum;
  price: number;
  priceLabel: string;
  location: string;
  city: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  fullAddress?: string;
  area: number;
  bedrooms: number;
  bathrooms: number;
  furnishing: string;
  parking: boolean;
  deposit?: number;
  maintenance?: number;
  facing?: string;
  floor?: string;
  totalFloors?: number;
  images: string[];
  imagePublicIds?: string[];
  amenities: string[];
  verified: boolean;
  featured?: boolean;
  ownerId?: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  details?: any;
  views?: number;
  leads?: number;
  rejectionReason?: string;
  fieldAgentName?: string;
  fieldNotes?: string;
  verifiedAt?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteVisitRecord {
  id: string;
  propertyId: string;
  userId?: string;
  userName: string;
  userPhone: string;
  userEmail?: string;
  date: string;
  timeSlot: string;
  status: 'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  rating?: number;
  ratingComment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyManagementRecord {
  id: string;
  ownerId?: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  flatDetails: string;
  address: string;
  city: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  fullAddress?: string;
  locality: string;
  serviceRequested: string;
  photos?: string[];
  status: 'SUBMITTED' | 'ADMIN_REVIEW' | 'LOCATION_CHECK_PASSED' | 'LOCATION_CHECK_REJECTED' | 'ASSIGNED_TEAM' | 'OWNER_CONTACTED' | 'COMPLETED';
  locationMatched: boolean;
  rejectionMessage?: string;
  assignedTeamMember?: string;
  contactNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HomeLoanRecord {
  id: string;
  userId?: string;
  userName: string;
  userPhone: string;
  userEmail?: string;
  loanType: string;
  propertyCost: number;
  loanAmount: number;
  tenureYears: number;
  monthlyIncome: number;
  existingEmi: number;
  calculatedEmi: number;
  selectedBank?: string;
  status: 'REQUESTED' | 'UNDER_REVIEW' | 'TEAM_CONTACTED' | 'DOCUMENTS_COLLECTED' | 'APPROVED' | 'REJECTED';
  assignedStaff?: string;
  contactNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BankLoanOfferRecord {
  id: string;
  bankName: string;
  bankCode: string;
  interestRateMin: number;
  interestRateMax?: number;
  minLoanAmount: number;
  maxLoanAmount: number;
  minTenureYears: number;
  maxTenureYears: number;
  processingFee: string;
  processingFeePercent?: number;
  maxLtvRatio: number;
  badge?: string;
  highlights?: string;
  rateValidityDate?: string;
  lastUpdatedDate?: string;
  iconType?: string;
  iconBg?: string;
  iconColor?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface RentalAgreementRecord {
  id: string;
  userId?: string;
  landlordName: string;
  landlordPhone: string;
  landlordEmail?: string;
  landlordAddress: string;
  tenantName: string;
  tenantPhone: string;
  tenantEmail?: string;
  tenantAddress: string;
  propertyAddress: string;
  monthlyRent: number;
  securityDeposit: number;
  leaseTermMonths: number;
  agreementStartDate: string;
  status: 'DRAFT' | 'SUBMITTED' | 'PAYMENT_PENDING' | 'PAID' | 'DOCUMENT_PREPARED' | 'SENT_TO_USER' | 'COMPLETED' | 'REJECTED';
  paymentAmount: number;
  paymentTxnId?: string;
  documentUrl?: string;
  preparedByStaff?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OwnerBackgroundRecord {
  id: string;
  userId?: string;
  flatNumber: string;
  buildingName: string;
  propertyAddress: string;
  city: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  fullAddress?: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  details?: any;
  views?: number;
  leads?: number;
  status: 'SUBMITTED' | 'PAYMENT_PENDING' | 'PAID' | 'ADMIN_CHECKING' | 'FIELD_WORK_ASSIGNED' | 'DETAILS_COLLECTED' | 'REPORT_GENERATED' | 'SENT_DIGITALLY' | 'COMPLETED' | 'REJECTED';
  paymentAmount: number;
  paymentTxnId?: string;
  ownershipVerified: boolean;
  legalDisputeClear: boolean;
  taxReceiptsVerified: boolean;
  societyDuesClear: boolean;
  reportSummary?: string;
  reportPdfUrl?: string;
  digitalSentAt?: string;
  fieldAgentNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  avatarUrl?: string;
  avatarPublicId?: string;
  dob?: string;
  gender?: string;
  userRole?: string;
  streetAddress?: string;
  city?: string;
  state?: string;
  pincode?: string;
  alternatePhone?: string | null;
  alternateEmail?: string | null;
  summary?: {
    savedCount?: number;
    activityCount?: number;
    propertiesCount?: number;
    servicesCount?: number;
  };
  settings?: any;
  createdAt: string;
  updatedAt?: string;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  role: string;
  phone: string;
  zone: string;
  activeTasks: number;
  completedThisWeek: number;
  avgTurnaroundHrs: number;
  initials: string;
}

class InMemoryStore {
  private getPersistPaths(): string[] {
    const cwd = process.cwd();
    const candidatePaths = [
      path.resolve(cwd, 'seedha-mock-store.json'),
      path.resolve(cwd, 'backend', 'seedha-mock-store.json'),
      path.resolve(cwd, '..', 'seedha-mock-store.json'),
    ];
    return Array.from(new Set(candidatePaths));
  }

  loadFromDisk() {
    try {
      const paths = this.getPersistPaths();
      for (const p of paths) {
        if (fs.existsSync(p)) {
          const raw = fs.readFileSync(p, 'utf8');
          const data = JSON.parse(raw);
          if (data.users?.length) this.users = data.users;
          if (data.properties?.length) this.properties = data.properties;
          if (data.siteVisits?.length) this.siteVisits = data.siteVisits;
          if (data.propertyManagementRequests?.length)
            this.propertyManagementRequests = data.propertyManagementRequests;
          if (data.homeLoanRequests?.length) this.homeLoanRequests = data.homeLoanRequests;
          if (data.rentalAgreementOrders?.length)
            this.rentalAgreementOrders = data.rentalAgreementOrders;
          if (data.ownerBackgroundChecks?.length)
            this.ownerBackgroundChecks = data.ownerBackgroundChecks;
          if (data.teamMembers?.length) this.teamMembers = data.teamMembers;
          break;
        }
      }
    } catch {
      // ignore
    }
  }

  saveToDisk() {
    try {
      const data = {
        users: this.users,
        properties: this.properties,
        siteVisits: this.siteVisits,
        propertyManagementRequests: this.propertyManagementRequests,
        homeLoanRequests: this.homeLoanRequests,
        rentalAgreementOrders: this.rentalAgreementOrders,
        ownerBackgroundChecks: this.ownerBackgroundChecks,
        teamMembers: this.teamMembers,
      };
      const jsonStr = JSON.stringify(data, null, 2);
      for (const p of this.getPersistPaths()) {
        try {
          fs.writeFileSync(p, jsonStr, 'utf8');
        } catch {
          // ignore individual path write error
        }
      }
    } catch {
      // ignore
    }
  }

  teamMembers: TeamMemberRecord[] = [
    {
      id: 'tm-1',
      name: 'Kavitha Reddy',
      role: 'Field Agent',
      phone: '+91 98490 12345',
      zone: 'HITEC City & Madhapur',
      activeTasks: 4,
      completedThisWeek: 12,
      avgTurnaroundHrs: 2.8,
      initials: 'KR',
    },
    {
      id: 'tm-2',
      name: 'Rajesh Varma',
      role: 'Verification Exec',
      phone: '+91 98480 23456',
      zone: 'Gachibowli & Financial District',
      activeTasks: 3,
      completedThisWeek: 9,
      avgTurnaroundHrs: 3.4,
      initials: 'RV',
    },
    {
      id: 'tm-3',
      name: 'Siddharth Rao',
      role: 'Loan Advisor',
      phone: '+91 98480 34567',
      zone: 'Central Hyderabad',
      activeTasks: 5,
      completedThisWeek: 15,
      avgTurnaroundHrs: 4.1,
      initials: 'SR',
    },
    {
      id: 'tm-4',
      name: 'Pooja Sharma',
      role: 'Legal Ops',
      phone: '+91 98480 45678',
      zone: 'Secunderabad & Jubilee Hills',
      activeTasks: 2,
      completedThisWeek: 18,
      avgTurnaroundHrs: 1.9,
      initials: 'PS',
    },
  ];

  users: UserRecord[] = [
    {
      id: 'usr_admin',
      name: 'Seedha Admin',
      email: 'admin@seedhaproperties.com',
      phone: '+919988776655',
      passwordHash: '$2b$10$epNzTj0hF5vG80X0Z3Qd7eZ1O5cO3Zf4i6zP7C5V8B8C9D0E1F2G3', // admin123
      role: UserRole.ADMIN,
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=faces&auto=format',
      city: 'Hyderabad',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr_rahul',
      name: 'Rahul Google User',
      email: 'rahul.google.test@gmail.com',
      phone: '+91 98490 63269',
      passwordHash: '$2b$10$epNzTj0hF5vG80X0Z3Qd7eZ1O5cO3Zf4i6zP7C5V8B8C9D0E1F2G3',
      role: UserRole.USER,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=faces&auto=format',
      dob: '1990-05-15',
      gender: 'Male',
      userRole: 'Owner',
      streetAddress: 'Plot 42, Road No. 36, Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500033',
      alternatePhone: null,
      alternateEmail: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr_dev_praghnesh',
      name: 'Rahul Google User',
      email: 'rahul.google.test@gmail.com',
      phone: '+91 98490 63269',
      passwordHash: '$2b$10$epNzTj0hF5vG80X0Z3Qd7eZ1O5cO3Zf4i6zP7C5V8B8C9D0E1F2G3',
      role: UserRole.USER,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=faces&auto=format',
      dob: '1990-05-15',
      gender: 'Male',
      userRole: 'Owner',
      streetAddress: 'Plot 42, Road No. 36, Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500033',
      alternatePhone: null,
      alternateEmail: null,
      createdAt: new Date().toISOString(),
    },
  ];

  constructor() {
    this.loadFromDisk();
  }

  properties: PropertyRecord[] = [
    {
      id: 'prop-buy-1',
      title: 'Aura Sky Villas - 4 BHK Luxury Villa',
      description: 'Exclusive 4 BHK ultra luxury gated villa in prime Gachibowli with private garden, home automation, and clubhouse access.',
      listingType: ListingTypeEnum.BUY,
      propertyType: 'villa',
      status: PropertyStatusEnum.PUBLISHED,
      price: 38500000,
      priceLabel: '₹3.85 Cr',
      location: 'Financial District, Gachibowli',
      city: 'Hyderabad',
      area: 4200,
      bedrooms: 4,
      bathrooms: 5,
      furnishing: 'fully-furnished',
      parking: true,
      facing: 'East',
      floor: 'Ground + 2',
      totalFloors: 3,
      images: [
        'https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?w=800&h=500&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&h=500&fit=crop&auto=format',
      ],
      amenities: ['Clubhouse', 'Private Pool', 'Gym', 'EV Charging', '24/7 Security'],
      verified: true,
      featured: true,
      ownerName: 'Venkatesh Rao',
      ownerPhone: '+919849012345',
      verifiedAt: new Date().toISOString(),
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prop-buy-2',
      title: 'Green Meadows Residency - 3 BHK Flat',
      description: 'Spacious 3 BHK apartment with panoramic skyline views, premium modular kitchen, and Vaastu compliant design.',
      listingType: ListingTypeEnum.BUY,
      propertyType: 'apartment',
      status: PropertyStatusEnum.PUBLISHED,
      price: 14500000,
      priceLabel: '₹1.45 Cr',
      location: 'Madhapur',
      city: 'Hyderabad',
      area: 1950,
      bedrooms: 3,
      bathrooms: 3,
      furnishing: 'semi-furnished',
      parking: true,
      facing: 'North-East',
      floor: '9th',
      totalFloors: 14,
      images: [
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&h=500&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1560472355-536de3962603?w=800&h=500&fit=crop&auto=format',
      ],
      amenities: ['Swimming Pool', 'Children Park', 'Power Backup', 'Badminton Court'],
      verified: true,
      featured: true,
      ownerName: 'Sunita Reddy',
      ownerPhone: '+919948098765',
      verifiedAt: new Date().toISOString(),
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prop-rent-1',
      title: 'Prestige High Fields - 3 BHK Premium Flat',
      description: 'Well-maintained 3 BHK flat ready to move in, fully furnished with split ACs, refrigerator, and high-speed Wi-Fi.',
      listingType: ListingTypeEnum.RENT,
      propertyType: 'apartment',
      status: PropertyStatusEnum.PUBLISHED,
      price: 52000,
      priceLabel: '₹52,000/mo',
      location: 'Nanakramguda, Financial District',
      city: 'Hyderabad',
      area: 1820,
      bedrooms: 3,
      bathrooms: 3,
      furnishing: 'fully-furnished',
      parking: true,
      deposit: 150000,
      maintenance: 4500,
      facing: 'North',
      floor: '12th',
      totalFloors: 25,
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&h=500&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1560472355-536de3962603?w=800&h=500&fit=crop&auto=format',
      ],
      amenities: ['Gymnasium', 'Supermarket on-premise', 'Covered Car Parking', 'Piped Gas'],
      verified: true,
      featured: true,
      ownerName: 'Kishore Kothari',
      ownerPhone: '+919885011223',
      verifiedAt: new Date().toISOString(),
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prop-comm-1',
      title: 'Cyber Towers Tech Park - Grade A Office Space',
      description: 'Plug-and-play modern corporate office space with 45 workstations, 2 conference rooms, server room, and cafeteria.',
      listingType: ListingTypeEnum.COMMERCIAL,
      propertyType: 'office',
      status: PropertyStatusEnum.PUBLISHED,
      price: 210000,
      priceLabel: '₹2.10 Lakh/mo',
      location: 'Hitec City, Madhapur',
      city: 'Hyderabad',
      area: 3200,
      bedrooms: 0,
      bathrooms: 4,
      furnishing: 'fully-furnished',
      parking: true,
      deposit: 1260000,
      maintenance: 18000,
      facing: 'East',
      floor: '4th',
      totalFloors: 10,
      images: [
        'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&h=500&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&h=500&fit=crop&auto=format',
      ],
      amenities: ['100% DG Backup', 'High Speed Elevators', 'Access Control Security', 'Central AC'],
      verified: true,
      featured: true,
      ownerName: 'Hyderabad Commercial Ventures Ltd',
      ownerPhone: '+919900112233',
      verifiedAt: new Date().toISOString(),
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'fm-prop-1',
      title: 'Private room in 3 BHK',
      description: 'Looking for a flatmate in a modern 3 BHK gated community. Private AC room with attached bathroom. Maid and cook available.',
      listingType: ListingTypeEnum.RENT,
      propertyType: 'flatmate',
      status: PropertyStatusEnum.PUBLISHED,
      price: 15000,
      priceLabel: '₹15,000/month',
      location: 'Gajuwaka, Vizag',
      city: 'Vizag',
      area: 450,
      bedrooms: 1,
      bathrooms: 1,
      furnishing: 'fully-furnished',
      parking: true,
      deposit: 30000,
      maintenance: 1200,
      images: [
        'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop&auto=format'
      ],
      amenities: ['Private Room', 'Attached Washroom', 'AC', 'WiFi', 'Cook Available', 'Washing Machine'],
      verified: true,
      featured: true,
      ownerName: 'Murali Krishna',
      ownerPhone: '+919849112233',
      latitude: 17.6900,
      longitude: 83.2100,
      pincode: '530026',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'fm-prop-2',
      title: '3 BHK Flat',
      description: 'Spacious private master bedroom for rent in a luxury high-rise flat in Kondapur, 5 mins from Google & Cyber Towers.',
      listingType: ListingTypeEnum.RENT,
      propertyType: 'flatmate',
      status: PropertyStatusEnum.PUBLISHED,
      price: 22000,
      priceLabel: '₹22,000/month',
      location: 'Kondapur, Hyderabad',
      city: 'Hyderabad',
      area: 520,
      bedrooms: 1,
      bathrooms: 1,
      furnishing: 'fully-furnished',
      parking: true,
      deposit: 44000,
      maintenance: 1500,
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600&h=400&fit=crop&auto=format'
      ],
      amenities: ['Private Master Bedroom', 'Gym', 'Swimming Pool', 'High Speed WiFi', 'Power Backup'],
      verified: true,
      featured: true,
      ownerName: 'Aditya Verma',
      ownerPhone: '+919988776655',
      latitude: 17.4690,
      longitude: 78.3580,
      pincode: '500084',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'fm-prop-3',
      title: '2 BHK Apartment',
      description: 'Shared room for a working professional or student in MVP Colony, walking distance to beach road, cafes, and bus stop.',
      listingType: ListingTypeEnum.RENT,
      propertyType: 'flatmate',
      status: PropertyStatusEnum.PUBLISHED,
      price: 12000,
      priceLabel: '₹12,000/month',
      location: 'MVP Colony, Vizag',
      city: 'Vizag',
      area: 320,
      bedrooms: 1,
      bathrooms: 1,
      furnishing: 'semi-furnished',
      parking: true,
      deposit: 20000,
      maintenance: 500,
      images: [
        'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&h=400&fit=crop&auto=format'
      ],
      amenities: ['Shared Room', 'Balcony', 'RO Water', 'Refrigerator', 'WiFi'],
      verified: false,
      featured: false,
      ownerName: 'Karthik Raja',
      ownerPhone: '+919701234567',
      latitude: 17.7390,
      longitude: 83.3350,
      pincode: '530017',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'fm-prop-4',
      title: 'High-Rise Shared Room Flatmate',
      description: 'Shared room in a stunning 3 BHK gated community in Financial District. Best suited for IT professionals in Gachibowli.',
      listingType: ListingTypeEnum.RENT,
      propertyType: 'flatmate',
      status: PropertyStatusEnum.PUBLISHED,
      price: 14000,
      priceLabel: '₹14,000/month',
      location: 'Financial District, Gachibowli',
      city: 'Hyderabad',
      area: 350,
      bedrooms: 1,
      bathrooms: 1,
      furnishing: 'fully-furnished',
      parking: true,
      deposit: 28000,
      maintenance: 1000,
      images: [
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop&auto=format'
      ],
      amenities: ['Shared Room', 'Clubhouse', 'Gym', 'WiFi', 'Power Backup', 'AC'],
      verified: true,
      featured: false,
      ownerName: 'Praneeth Kumar',
      ownerPhone: '+919849554433',
      latitude: 17.4180,
      longitude: 78.3420,
      pincode: '500032',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  siteVisits: SiteVisitRecord[] = [];
  propertyManagementRequests: PropertyManagementRecord[] = [];
  homeLoanRequests: HomeLoanRecord[] = [];
  rentalAgreementOrders: RentalAgreementRecord[] = [];
  ownerBackgroundChecks: OwnerBackgroundRecord[] = [];
  bankLoanOffers: BankLoanOfferRecord[] = [
    {
      id: 'offer-sbi',
      bankName: 'State Bank of India (SBI)',
      bankCode: 'sbi',
      interestRateMin: 8.40,
      interestRateMax: 9.05,
      minLoanAmount: 500000,
      maxLoanAmount: 150000000,
      minTenureYears: 5,
      maxTenureYears: 30,
      processingFee: 'Nil (Special campaign offer)',
      processingFeePercent: 0.0,
      maxLtvRatio: 90.0,
      badge: 'Lowest Rate',
      highlights: 'Daily reducing balance calculation, 0.05% concession for women borrowers, zero prepayment penalty.',
      rateValidityDate: 'Valid through 31 Dec 2026',
      lastUpdatedDate: '23 Nov 2026',
      iconType: 'sbi',
      iconBg: '#E0F2FE',
      iconColor: '#0284C7',
      isActive: true,
      sortOrder: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'offer-hdfc',
      bankName: 'HDFC Bank',
      bankCode: 'hdfc',
      interestRateMin: 8.50,
      interestRateMax: 9.15,
      minLoanAmount: 500000,
      maxLoanAmount: 120000000,
      minTenureYears: 5,
      maxTenureYears: 30,
      processingFee: '0.25% (Min ₹3,000, Max ₹10,000) + GST',
      processingFeePercent: 0.25,
      maxLtvRatio: 85.0,
      badge: 'Fast Sanction',
      highlights: 'Digital in-principle sanction in 48 hours, doorstep document collection.',
      rateValidityDate: 'Valid through 31 Dec 2026',
      lastUpdatedDate: '23 Nov 2026',
      iconType: 'hdfc',
      iconBg: '#FEF3C7',
      iconColor: '#D97706',
      isActive: true,
      sortOrder: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'offer-icici',
      bankName: 'ICICI Bank',
      bankCode: 'icici',
      interestRateMin: 8.60,
      interestRateMax: 9.25,
      minLoanAmount: 500000,
      maxLoanAmount: 100000000,
      minTenureYears: 5,
      maxTenureYears: 30,
      processingFee: '0.50% (Min ₹3,500) + GST',
      processingFeePercent: 0.50,
      maxLtvRatio: 85.0,
      badge: 'Pre-Approved',
      highlights: 'Express home loan pre-approval online with minimal documentation.',
      rateValidityDate: 'Valid through 31 Dec 2026',
      lastUpdatedDate: '23 Nov 2026',
      iconType: 'icici',
      iconBg: '#F1F5F9',
      iconColor: '#475569',
      isActive: true,
      sortOrder: 3,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'offer-axis',
      bankName: 'Axis Bank',
      bankCode: 'axis',
      interestRateMin: 8.75,
      interestRateMax: 9.35,
      minLoanAmount: 500000,
      maxLoanAmount: 90000000,
      minTenureYears: 5,
      maxTenureYears: 30,
      processingFee: '₹10,000 flat + GST',
      processingFeePercent: 0.35,
      maxLtvRatio: 80.0,
      badge: 'Flexible Tenure',
      highlights: 'Shubh Aarambh Home Loan: 12 EMIs waived on regular repayment.',
      rateValidityDate: 'Valid through 31 Dec 2026',
      lastUpdatedDate: '23 Nov 2026',
      iconType: 'axis',
      iconBg: '#FEF9C3',
      iconColor: '#CA8A04',
      isActive: true,
      sortOrder: 4,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'offer-bob',
      bankName: 'Bank of Baroda',
      bankCode: 'bob',
      interestRateMin: 8.45,
      interestRateMax: 9.10,
      minLoanAmount: 500000,
      maxLoanAmount: 100000000,
      minTenureYears: 5,
      maxTenureYears: 30,
      processingFee: '0.25% (Min ₹2,500, Max ₹8,000) + GST',
      processingFeePercent: 0.25,
      maxLtvRatio: 90.0,
      badge: 'Low Processing Fee',
      highlights: 'Baroda Home Loan linked to BRLLR, concession on green rated buildings.',
      rateValidityDate: 'Valid through 31 Dec 2026',
      lastUpdatedDate: '23 Nov 2026',
      iconType: 'bob',
      iconBg: '#FFEDD5',
      iconColor: '#EA580C',
      isActive: true,
      sortOrder: 5,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

export const mockDb = new InMemoryStore();
