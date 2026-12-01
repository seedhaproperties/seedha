var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Post, Get, Body, Param, Query, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ChatService } from './chat.service.js';
import { SendChatMessageDto, UnlockChatDto, MarkChatPaymentDto, ChatWebhookDto, } from './chat.dto.js';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard.js';
let ChatController = class ChatController {
    chatService;
    constructor(chatService) {
        this.chatService = chatService;
    }
    resolveUserId(req, explicitUserId) {
        return (req?.user?.sub ||
            explicitUserId ||
            req?.headers?.['x-user-id'] ||
            undefined);
    }
    sendMessage(dto, req) {
        const userId = this.resolveUserId(req, dto.userId);
        return this.chatService.sendMessage(dto, userId);
    }
    getChatStatus(propertyId, queryUserId, req) {
        const userId = this.resolveUserId(req, queryUserId);
        return this.chatService.getChatStatus(propertyId, userId);
    }
    unlockChat(dto, req) {
        const userId = this.resolveUserId(req, dto.userId);
        return this.chatService.unlockChat(dto, userId);
    }
    markPaymentCompleted(dto, req) {
        const userId = this.resolveUserId(req, dto.userId);
        return this.chatService.markPaymentCompleted(dto, userId);
    }
    listConversations(queryUserId, req) {
        const userId = this.resolveUserId(req, queryUserId);
        return this.chatService.listConversations(userId);
    }
    getConversation(propertyId, queryUserId, req) {
        const userId = this.resolveUserId(req, queryUserId);
        return this.chatService.getConversation(propertyId, userId);
    }
    handleWebhook(dto) {
        return this.chatService.handleWebhook(dto);
    }
};
__decorate([
    Post('message'),
    ApiOperation({ summary: 'Send text or photo message between property owner and customer' }),
    __param(0, Body()),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SendChatMessageDto, Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "sendMessage", null);
__decorate([
    Get('status/:propertyId'),
    ApiOperation({ summary: 'Check if direct owner chat is unlocked for property' }),
    __param(0, Param('propertyId')),
    __param(1, Query('userId')),
    __param(2, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "getChatStatus", null);
__decorate([
    Post('unlock'),
    ApiOperation({ summary: 'Unlock direct real-time chat after ₹99 payment' }),
    __param(0, Body()),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [UnlockChatDto, Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "unlockChat", null);
__decorate([
    Post('mark-paid'),
    ApiOperation({ summary: 'Update in-chat escrow payment prompt status to COMPLETED' }),
    __param(0, Body()),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [MarkChatPaymentDto, Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "markPaymentCompleted", null);
__decorate([
    Get('conversations'),
    ApiOperation({ summary: 'List active conversations for the current user' }),
    __param(0, Query('userId')),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "listConversations", null);
__decorate([
    Get('conversation/:propertyId'),
    ApiOperation({ summary: 'Get full conversation history and unlock status for property' }),
    __param(0, Param('propertyId')),
    __param(1, Query('userId')),
    __param(2, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "getConversation", null);
__decorate([
    Post('webhook'),
    ApiOperation({ summary: 'Webhook endpoint for receiving real-time chat messages and delivery status' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ChatWebhookDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "handleWebhook", null);
ChatController = __decorate([
    ApiTags('Chat & Messaging'),
    ApiBearerAuth(),
    Public(),
    UseGuards(JwtAuthGuard),
    Controller(['api/v1/chat', 'api/chat']),
    __metadata("design:paramtypes", [ChatService])
], ChatController);
export { ChatController };
//# sourceMappingURL=chat.controller.js.map