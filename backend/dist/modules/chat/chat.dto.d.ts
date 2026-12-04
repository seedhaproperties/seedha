export declare class SendChatMessageDto {
    propertyId: string;
    userId?: string;
    ownerName?: string;
    ownerPhone?: string;
    propertyTitle?: string;
    senderName?: string;
    senderType?: string;
    senderRole?: string;
    text?: string;
    message?: string;
    imageUrl?: string;
    isPaymentPrompt?: boolean;
    paymentAmount?: number;
    paymentStatus?: string;
    paymentTxnId?: string;
}
export declare class UnlockChatDto {
    propertyId: string;
    userId?: string;
    paymentTxnId?: string;
    amount?: number;
    ownerName?: string;
    ownerPhone?: string;
    senderName?: string;
    propertyTitle?: string;
}
export declare class MarkChatPaymentDto {
    propertyId: string;
    messageId?: string;
    paymentTxnId?: string;
    amount?: number;
    paymentStatus?: string;
    userId?: string;
}
export declare class ChatWebhookDto {
    event: string;
    payload: any;
}
