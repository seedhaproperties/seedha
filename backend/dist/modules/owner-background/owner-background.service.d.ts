import { OwnerBackgroundRecord } from '../../common/mock-db.js';
import { RequestOwnerBackgroundDto, PayOwnerBackgroundDto } from './owner-background.dto.js';
import { PrismaService } from '../../database/prisma.service.js';
export declare class OwnerBackgroundService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    hasPaidAccess(userId?: string): Promise<{
        paid: boolean;
        fee: number;
        transaction: null;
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
    createRequest(dto: RequestOwnerBackgroundDto, userId?: string): Promise<{
        message: string;
        request: OwnerBackgroundRecord;
        fee: number;
        currency: string;
    }>;
    payAndSubmit(id: string, dto: PayOwnerBackgroundDto): Promise<{
        message: string;
        record: OwnerBackgroundRecord;
    }>;
    getReport(id: string): Promise<{
        id: string;
        flatNumber: string;
        buildingName: string;
        propertyAddress: string;
        city: string;
        ownerName: string;
        ownerPhone: string;
        status: "SUBMITTED" | "PAYMENT_PENDING" | "PAID" | "ADMIN_CHECKING" | "FIELD_WORK_ASSIGNED" | "DETAILS_COLLECTED" | "REPORT_GENERATED" | "SENT_DIGITALLY" | "COMPLETED" | "REJECTED";
        verificationChecklist: {
            ownershipTitleDeed: string;
            encumbranceCertificateEC: string;
            municipalTaxReceipts: string;
            societyMaintenanceDues: string;
        };
        reportSummary: string | undefined;
        downloadPdfUrl: string | undefined;
        digitalSentAt: string | undefined;
    }>;
    getMyChecks(phoneOrUserId: string): Promise<OwnerBackgroundRecord[] | {
        id: string;
        userId: string | null;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        flatNumber: string;
        buildingName: string;
        propertyAddress: string;
        city: string;
        ownerName: string;
        ownerPhone: string;
        paymentAmount: number;
        paymentTxnId: string | null;
        ownershipVerified: boolean;
        legalDisputeClear: boolean;
        taxReceiptsVerified: boolean;
        societyDuesClear: boolean;
        reportSummary: string | null;
        reportPdfUrl: string | null;
        digitalSentAt: Date | null;
        fieldAgentNotes: string | null;
    }[]>;
}
