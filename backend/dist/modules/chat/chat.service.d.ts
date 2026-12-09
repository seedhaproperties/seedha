import { PrismaService } from '../../database/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { FirebaseNotificationService } from '../firebase-notification/firebase-notification.service.js';
import { EventsGateway } from '../events/events.gateway.js';
import { SendChatMessageDto, UnlockChatDto, MarkChatPaymentDto, ChatWebhookDto } from './chat.dto.js';
export declare class ChatService {
    private readonly prisma;
    private readonly emailService;
    private readonly notificationService;
    private readonly eventsGateway?;
    private readonly logger;
    constructor(prisma: PrismaService, emailService: EmailService, notificationService: FirebaseNotificationService, eventsGateway?: EventsGateway | undefined);
    private encodeMessageText;
    private decodeMessageText;
    private stripRefTag;
    private buildOwnerPhoneWithRef;
    private mapMessageRecord;
    private normalizeUserId;
    private findOrCreateMemoryConversation;
    private findDbConversation;
    private ensureDbConversation;
    private generateOwnerReply;
    private dispatchNotifications;
    sendMessage(dto: SendChatMessageDto, userId?: string): Promise<{
        success: boolean;
        error: string;
        conversationId?: undefined;
        userMessage?: undefined;
        ownerReply?: undefined;
    } | {
        success: boolean;
        conversationId: string;
        userMessage: any;
        ownerReply: any;
        error?: undefined;
    }>;
    unlockChat(dto: UnlockChatDto, userId?: string): Promise<{
        success: boolean;
        isUnlocked: boolean;
        unlockFee: number;
        paidTxnId: string;
        systemMessage: any;
    }>;
    markPaymentCompleted(dto: MarkChatPaymentDto, userId?: string): Promise<{
        success: boolean;
        paymentStatus: string;
        paymentTxnId: string;
        amount: number;
    }>;
    getConversation(propertyId: string, userId?: string): Promise<{
        id: string;
        propertyId: string;
        userId: string;
        ownerName: string;
        ownerPhone: string;
        isUnlocked: boolean;
        property: {
            id: string;
            title: string;
            city: string;
            ownerPhone: string;
            images: string[];
            priceLabel: string;
            location: string;
            ownerName: string;
        } | null;
        messages: {
            id: any;
            text: string;
            message: string;
            imageUrl: any;
            from: string;
            senderType: any;
            senderRole: string;
            senderName: any;
            createdAt: any;
            isPaymentPrompt: boolean;
            paymentAmount: any;
            paymentStatus: any;
            paymentTxnId: any;
        }[];
    } | {
        id: string;
        propertyId: string;
        userId: string;
        ownerName: string;
        ownerPhone: string;
        isUnlocked: boolean;
        messages: {
            id: any;
            text: string;
            message: string;
            imageUrl: any;
            from: string;
            senderType: any;
            senderRole: string;
            senderName: any;
            createdAt: any;
            isPaymentPrompt: boolean;
            paymentAmount: any;
            paymentStatus: any;
            paymentTxnId: any;
        }[];
        property?: undefined;
    } | null>;
    listConversations(userId?: string): Promise<any[]>;
    getChatStatus(propertyId: string, userId?: string): Promise<{
        isUnlocked: boolean;
        unlockFee: number;
        paidTxnId?: undefined;
        purpose?: undefined;
    } | {
        isUnlocked: boolean;
        unlockFee: number;
        paidTxnId: string | undefined;
        purpose: string;
    }>;
    handleWebhook(dto: ChatWebhookDto): Promise<{
        success: boolean;
        receivedEvent: string;
        timestamp: string;
    }>;
}
