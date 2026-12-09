import { PropertyManagementRecord } from '../../common/mock-db.js';
import { SubmitPropertyManagementDto } from './property-management.dto.js';
import { PrismaService } from '../../database/prisma.service.js';
export declare class PropertyManagementService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    hasTenantVisitingAccess(userId?: string): Promise<{
        paid: boolean;
        fee: number;
        transaction?: undefined;
    } | {
        paid: boolean;
        fee: number;
        transaction: {
            id: string;
            userId: string | null;
            propertyId: string | null;
            amount: number;
            purpose: string;
            gateway: string;
            gatewayTxnId: string;
            paymentStatus: string;
            customerName: string;
            customerPhone: string;
            customerEmail: string | null;
            metadata: string | null;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    submitRequest(dto: SubmitPropertyManagementDto, userId?: string): Promise<{
        message: string;
        request: PropertyManagementRecord;
    }>;
    getMyRequests(phoneOrUserId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        ownerId: string | null;
        ownerName: string;
        ownerPhone: string;
        ownerEmail: string | null;
        flatDetails: string;
        address: string;
        city: string;
        locality: string;
        serviceRequested: string;
        photos: string[];
        locationMatched: boolean;
        rejectionMessage: string | null;
        assignedTeamMember: string | null;
        contactNotes: string | null;
    }[] | PropertyManagementRecord[]>;
    findOne(id: string): Promise<PropertyManagementRecord | {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        ownerId: string | null;
        ownerName: string;
        ownerPhone: string;
        ownerEmail: string | null;
        flatDetails: string;
        address: string;
        city: string;
        locality: string;
        serviceRequested: string;
        photos: string[];
        locationMatched: boolean;
        rejectionMessage: string | null;
        assignedTeamMember: string | null;
        contactNotes: string | null;
    }>;
}
