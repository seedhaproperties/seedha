var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class SendChatMessageDto {
    propertyId;
    userId;
    ownerName;
    ownerPhone;
    propertyTitle;
    senderName;
    senderType;
    senderRole;
    text;
    message;
    imageUrl;
    isPaymentPrompt;
    paymentAmount;
    paymentStatus;
    paymentTxnId;
}
__decorate([
    ApiProperty({ example: 'prop-buy-1' }),
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "propertyId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'usr_1794812268930' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "userId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Venkatesh Rao' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "ownerName", void 0);
__decorate([
    ApiPropertyOptional({ example: '+919876543210' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "ownerPhone", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Modern Villa in Jubilee Hills' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "propertyTitle", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Rahul Sharma' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "senderName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'USER', description: 'USER | OWNER | ADMIN | SYSTEM' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "senderType", void 0);
__decorate([
    ApiPropertyOptional({ example: 'CUSTOMER', description: 'CUSTOMER | OWNER' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "senderRole", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Hi, is this property available for physical visit this Sunday?' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "text", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Hi, is this property available?' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "message", void 0);
__decorate([
    ApiPropertyOptional({ example: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "imageUrl", void 0);
__decorate([
    ApiPropertyOptional({ example: false }),
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], SendChatMessageDto.prototype, "isPaymentPrompt", void 0);
__decorate([
    ApiPropertyOptional({ example: 2000 }),
    IsOptional(),
    IsNumber(),
    __metadata("design:type", Number)
], SendChatMessageDto.prototype, "paymentAmount", void 0);
__decorate([
    ApiPropertyOptional({ example: 'PENDING' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "paymentStatus", void 0);
__decorate([
    ApiPropertyOptional({ example: 'TXN_123456' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SendChatMessageDto.prototype, "paymentTxnId", void 0);
export class UnlockChatDto {
    propertyId;
    userId;
    paymentTxnId;
    amount;
    ownerName;
    ownerPhone;
    senderName;
    propertyTitle;
}
__decorate([
    ApiProperty({ example: 'prop-buy-1' }),
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], UnlockChatDto.prototype, "propertyId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'usr_1794812268930' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UnlockChatDto.prototype, "userId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'TXN_UNLOCK_99' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UnlockChatDto.prototype, "paymentTxnId", void 0);
__decorate([
    ApiPropertyOptional({ example: 99 }),
    IsOptional(),
    IsNumber(),
    __metadata("design:type", Number)
], UnlockChatDto.prototype, "amount", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Venkatesh Rao' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UnlockChatDto.prototype, "ownerName", void 0);
__decorate([
    ApiPropertyOptional({ example: '+919876543210' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UnlockChatDto.prototype, "ownerPhone", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Rahul Sharma' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UnlockChatDto.prototype, "senderName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Modern Villa in Jubilee Hills' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UnlockChatDto.prototype, "propertyTitle", void 0);
export class MarkChatPaymentDto {
    propertyId;
    messageId;
    paymentTxnId;
    amount;
    paymentStatus;
    userId;
}
__decorate([
    ApiProperty({ example: 'prop-buy-1' }),
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], MarkChatPaymentDto.prototype, "propertyId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'msg-id-1' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], MarkChatPaymentDto.prototype, "messageId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'TXN_TOKEN_2000' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], MarkChatPaymentDto.prototype, "paymentTxnId", void 0);
__decorate([
    ApiPropertyOptional({ example: 2000 }),
    IsOptional(),
    IsNumber(),
    __metadata("design:type", Number)
], MarkChatPaymentDto.prototype, "amount", void 0);
__decorate([
    ApiPropertyOptional({ example: 'COMPLETED' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], MarkChatPaymentDto.prototype, "paymentStatus", void 0);
__decorate([
    ApiPropertyOptional({ example: 'usr_1794812268930' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], MarkChatPaymentDto.prototype, "userId", void 0);
export class ChatWebhookDto {
    event;
    payload;
}
__decorate([
    ApiProperty({ example: 'message.received' }),
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], ChatWebhookDto.prototype, "event", void 0);
__decorate([
    ApiProperty({ example: { conversationId: 'c-1', text: 'Confirmed visit' } }),
    IsNotEmpty(),
    __metadata("design:type", Object)
], ChatWebhookDto.prototype, "payload", void 0);
//# sourceMappingURL=chat.dto.js.map