import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { FirebaseNotificationService } from '../firebase-notification/firebase-notification.service.js';
import { NotificationQueueService } from '../jobs/notification-queue.service.js';
import { CreatePaymentOrderDto, VerifyPaymentDto } from './payments.dto.js';
export declare class PaymentsService {
    private readonly prisma;
    private readonly emailService;
    private readonly notificationService?;
    private readonly configService?;
    private readonly notificationQueue?;
    private readonly logger;
    constructor(prisma: PrismaService, emailService: EmailService, notificationService?: FirebaseNotificationService | undefined, configService?: ConfigService | undefined, notificationQueue?: NotificationQueueService | undefined);
    private getConfigValue;
    getPublicConfig(): {
        keyId: string;
        mode: string;
        currency: string;
        webhookConfigured: boolean;
    };
    private verifyHmacSha256;
    private resolveDbPropertyId;
    private resolveTargetUserId;
    createOrder(dto: CreatePaymentOrderDto, userId?: string): Promise<{
        success: boolean;
        orderId: string;
        razorpayOrderId: string;
        receipt: string;
        amount: number;
        amountInPaise: number;
        currency: string;
        purpose: string;
        propertyId: string | undefined;
        customerName: string;
        customerPhone: string;
        customerEmail: string | undefined;
        gateway: string;
        keyId: string;
        mode: string;
        orderSource: "razorpay_api" | "local_test";
    }>;
    private dispatchPaymentSideEffects;
    verifyPayment(dto: VerifyPaymentDto, userId?: string): Promise<{
        success: boolean;
        message: string;
        signatureVerified: boolean;
        transaction: {
            id: any;
            referenceId: string;
            orderId: string;
            amount: any;
            purpose: any;
            propertyId: any;
            status: "CANCELLED" | "SUCCESS" | "FAILED";
            paidAt: any;
            customerName: any;
            customerPhone: any;
        };
    }>;
    cancelPayment(dto: VerifyPaymentDto, userId?: string): Promise<{
        success: boolean;
        message: string;
        signatureVerified: boolean;
        transaction: {
            id: any;
            referenceId: string;
            orderId: string;
            amount: any;
            purpose: any;
            propertyId: any;
            status: "CANCELLED" | "SUCCESS" | "FAILED";
            paidAt: any;
            customerName: any;
            customerPhone: any;
        };
    }>;
    getMyTransactions(userId?: string, phone?: string): Promise<{
        id: string;
        referenceId: string;
        amount: number;
        amountLabel: string;
        purpose: string;
        status: string;
        dateTime: string;
        paidTo: string;
        customerName: string;
        customerPhone: string;
        property: {
            id: string;
            city: string;
            title: string;
            priceLabel: string;
            location: string;
            images: string[];
        } | null;
    }[]>;
    getAllTransactions(): Promise<{
        id: string;
        referenceId: string;
        amount: number;
        amountLabel: string;
        purpose: string;
        status: string;
        gateway: string;
        customerName: string;
        customerPhone: string;
        createdAt: Date;
        user: {
            id: string;
            email: string;
            phone: string;
            name: string;
        } | null;
        property: {
            id: string;
            city: string;
            title: string;
            location: string;
        } | null;
    }[]>;
    handleWebhook(payload: any, signature?: string, rawBody?: string): Promise<{
        status: string;
        received: boolean;
        event: any;
        paymentStatus: "CANCELLED" | "SUCCESS" | "FAILED" | "REFUNDED";
    }>;
    processRefund(transactionId: string, reason?: string): Promise<{
        success: boolean;
        message: string;
        transaction: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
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
        };
    }>;
    getTermsAndConditions(): {
        title: string;
        lastUpdated: string;
        sections: {
            heading: string;
            content: string;
        }[];
    };
}
