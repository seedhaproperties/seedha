import { PaymentsService } from './payments.service.js';
import { CreatePaymentOrderDto, VerifyPaymentDto } from './payments.dto.js';
export declare class PaymentsController {
    private readonly paymentsService;
    constructor(paymentsService: PaymentsService);
    getPublicConfig(): {
        keyId: string;
        mode: string;
        currency: string;
        webhookConfigured: boolean;
    };
    createOrder(dto: CreatePaymentOrderDto, req: any): Promise<{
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
    verifyPayment(dto: VerifyPaymentDto, req: any): Promise<{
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
    cancelPayment(dto: VerifyPaymentDto, req: any): Promise<{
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
    handleWebhook(payload: any, signature?: string, req?: any): Promise<{
        status: string;
        received: boolean;
        event: any;
        paymentStatus: "CANCELLED" | "SUCCESS" | "FAILED" | "REFUNDED";
    }>;
    processRefund(id: string, reason?: string): Promise<{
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
    getMyTransactions(phone?: string, req?: any): Promise<{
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
    getTerms(): {
        title: string;
        lastUpdated: string;
        sections: {
            heading: string;
            content: string;
        }[];
    };
}
