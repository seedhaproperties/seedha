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
import { Controller, Post, Get, Body, Request, Query, Headers, Param, UseGuards, SetMetadata } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentOrderDto, VerifyPaymentDto } from './payments.dto.js';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { RateLimitGuard, RateLimit } from '../redis/rate-limit.guard.js';
let PaymentsController = class PaymentsController {
    paymentsService;
    constructor(paymentsService) {
        this.paymentsService = paymentsService;
    }
    getPublicConfig() {
        return this.paymentsService.getPublicConfig();
    }
    createOrder(dto, req) {
        return this.paymentsService.createOrder(dto, req.user?.sub);
    }
    verifyPayment(dto, req) {
        return this.paymentsService.verifyPayment(dto, req.user?.sub);
    }
    cancelPayment(dto, req) {
        return this.paymentsService.cancelPayment(dto, req.user?.sub);
    }
    handleWebhook(payload, signature, req) {
        const rawBody = req?.rawBody ? String(req.rawBody) : undefined;
        return this.paymentsService.handleWebhook(payload, signature, rawBody);
    }
    processRefund(id, reason) {
        return this.paymentsService.processRefund(id, reason);
    }
    getMyTransactions(phone, req) {
        return this.paymentsService.getMyTransactions(req?.user?.sub, phone);
    }
    getAllTransactions() {
        return this.paymentsService.getAllTransactions();
    }
    getTerms() {
        return this.paymentsService.getTermsAndConditions();
    }
};
__decorate([
    Public(),
    Get('config'),
    ApiOperation({ summary: 'Get public Razorpay checkout configuration (keyId & mode)' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "getPublicConfig", null);
__decorate([
    Post('create-order'),
    UseGuards(RateLimitGuard),
    RateLimit(20, 60),
    ApiOperation({ summary: 'Create a Razorpay / payment gateway order' }),
    __param(0, Body()),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreatePaymentOrderDto, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "createOrder", null);
__decorate([
    Post('verify'),
    UseGuards(RateLimitGuard),
    RateLimit(20, 60),
    ApiOperation({ summary: 'Verify Razorpay signature and record transaction status in database' }),
    __param(0, Body()),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [VerifyPaymentDto, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "verifyPayment", null);
__decorate([
    Post('cancel'),
    ApiOperation({ summary: 'Record a cancelled checkout attempt in database' }),
    __param(0, Body()),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [VerifyPaymentDto, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "cancelPayment", null);
__decorate([
    Public(),
    Post('webhook'),
    ApiOperation({ summary: 'Razorpay Webhook receiver for live/test payment events' }),
    __param(0, Body()),
    __param(1, Headers('x-razorpay-signature')),
    __param(2, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "handleWebhook", null);
__decorate([
    UseGuards(RolesGuard),
    SetMetadata('roles', ['ADMIN']),
    Post(':id/refund'),
    ApiOperation({ summary: 'Process refund for a payment transaction' }),
    __param(0, Param('id')),
    __param(1, Body('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "processRefund", null);
__decorate([
    Get('my'),
    ApiOperation({ summary: 'Get current user payment transaction history and receipts' }),
    __param(0, Query('phone')),
    __param(1, Request()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "getMyTransactions", null);
__decorate([
    UseGuards(RolesGuard),
    SetMetadata('roles', ['ADMIN']),
    Get('all'),
    ApiOperation({ summary: 'Get all platform transactions (Admin / Management View)' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "getAllTransactions", null);
__decorate([
    Get('terms-and-conditions'),
    ApiOperation({ summary: 'Get Payment Gateway Terms and Conditions' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "getTerms", null);
PaymentsController = __decorate([
    ApiTags('Payments & Transactions'),
    ApiBearerAuth(),
    UseGuards(JwtAuthGuard),
    Controller(['api/v1/payments', 'api/payments']),
    __metadata("design:paramtypes", [PaymentsService])
], PaymentsController);
export { PaymentsController };
//# sourceMappingURL=payments.controller.js.map