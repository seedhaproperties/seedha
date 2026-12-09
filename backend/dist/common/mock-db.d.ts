import { UserRole, ListingTypeEnum, PropertyStatusEnum } from './constants.js';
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
export interface ChatMessageRecord {
    id: string;
    conversationId: string;
    senderId: string;
    senderName: string;
    senderType: 'USER' | 'OWNER' | 'ADMIN' | 'SYSTEM';
    text: string;
    imageUrl?: string | null;
    isPaymentPrompt?: boolean;
    paymentAmount?: number | null;
    paymentStatus?: string | null;
    paymentTxnId?: string | null;
    createdAt: string;
}
export interface ChatConversationRecord {
    id: string;
    propertyId: string;
    userId: string;
    ownerName: string;
    ownerPhone: string;
    propertyTitle?: string;
    isUnlocked?: boolean;
    paidTxnId?: string;
    messages: ChatMessageRecord[];
    createdAt: string;
    updatedAt: string;
}
export interface ChatUnlockRecord {
    id: string;
    propertyId: string;
    userId: string;
    amount: number;
    gatewayTxnId: string;
    purpose: string;
    createdAt: string;
}
export interface NotificationRecord {
    id: string;
    userId?: string;
    type: 'message' | 'visit' | 'property' | 'loan' | 'verified';
    title: string;
    body: string;
    time: string;
    unread: boolean;
    screen?: string;
    params?: any;
    createdAt: string;
}
declare class InMemoryStore {
    private getPersistPaths;
    loadFromDisk(): void;
    saveToDisk(): void;
    teamMembers: TeamMemberRecord[];
    savedPropertiesByUser: Record<string, string[]>;
    propertyDraftsByUser: Record<string, any[]>;
    users: UserRecord[];
    constructor();
    properties: PropertyRecord[];
    siteVisits: SiteVisitRecord[];
    propertyManagementRequests: PropertyManagementRecord[];
    homeLoanRequests: HomeLoanRecord[];
    rentalAgreementOrders: RentalAgreementRecord[];
    ownerBackgroundChecks: OwnerBackgroundRecord[];
    chatConversations: ChatConversationRecord[];
    chatUnlocks: ChatUnlockRecord[];
    notifications: NotificationRecord[];
    readNotificationIds: Record<string, string[]>;
    bankLoanOffers: BankLoanOfferRecord[];
}
export declare const mockDb: InMemoryStore;
export {};
