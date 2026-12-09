import { PropertyManagementService } from './property-management.service.js';
import { SubmitPropertyManagementDto } from './property-management.dto.js';
export declare class PropertyManagementController {
    private readonly pmService;
    constructor(pmService: PropertyManagementService);
    checkTenantVisitingAccess(req: any): Promise<{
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
    submitRequest(dto: SubmitPropertyManagementDto, req: any): Promise<{
        message: string;
        request: import("../../common/mock-db.js").PropertyManagementRecord;
    }>;
    getMyRequests(req: any): Promise<{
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
    }[] | import("../../common/mock-db.js").PropertyManagementRecord[]>;
    findOne(id: string): Promise<import("../../common/mock-db.js").PropertyManagementRecord | {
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
