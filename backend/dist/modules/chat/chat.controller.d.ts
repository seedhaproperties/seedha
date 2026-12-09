import { ChatService } from './chat.service.js';
import { SendChatMessageDto, UnlockChatDto, MarkChatPaymentDto, ChatWebhookDto } from './chat.dto.js';
export declare class ChatController {
    private readonly chatService;
    constructor(chatService: ChatService);
    private resolveUserId;
    sendMessage(dto: SendChatMessageDto, req: any): Promise<{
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
    getChatStatus(propertyId: string, queryUserId: string | undefined, req: any): Promise<{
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
    unlockChat(dto: UnlockChatDto, req: any): Promise<{
        success: boolean;
        isUnlocked: boolean;
        unlockFee: number;
        paidTxnId: string;
        systemMessage: any;
    }>;
    markPaymentCompleted(dto: MarkChatPaymentDto, req: any): Promise<{
        success: boolean;
        paymentStatus: string;
        paymentTxnId: string;
        amount: number;
    }>;
    listConversations(queryUserId: string | undefined, req: any): Promise<any[]>;
    getConversation(propertyId: string, queryUserId: string | undefined, req: any): Promise<{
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
    handleWebhook(dto: ChatWebhookDto): Promise<{
        success: boolean;
        receivedEvent: string;
        timestamp: string;
    }>;
}
