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
var PaymentsService_1;
import { Injectable, Logger, BadRequestException, UnauthorizedException, Optional, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { FirebaseNotificationService } from '../firebase-notification/firebase-notification.service.js';
import { NotificationQueueService } from '../jobs/notification-queue.service.js';
let PaymentsService = PaymentsService_1 = class PaymentsService {
    prisma;
    emailService;
    notificationService;
    configService;
    notificationQueue;
    logger = new Logger(PaymentsService_1.name);
    constructor(prisma, emailService, notificationService, configService, notificationQueue) {
        this.prisma = prisma;
        this.emailService = emailService;
        this.notificationService = notificationService;
        this.configService = configService;
        this.notificationQueue = notificationQueue;
    }
    getConfigValue(key) {
        return (this.configService?.get(key) ||
            process.env[key] ||
            '').trim();
    }
    getPublicConfig() {
        const keyId = this.getConfigValue('RAZORPAY_KEY_ID');
        const keySecret = this.getConfigValue('RAZORPAY_KEY_SECRET');
        const isRealKey = Boolean(keyId) && !/YOUR_|seedha_demo/i.test(keyId) && Boolean(keySecret);
        const mode = !isRealKey
            ? 'simulation'
            : keyId.startsWith('rzp_live_')
                ? 'live'
                : 'test';
        return {
            keyId: keyId || 'rzp_test_simulation_key',
            mode,
            currency: 'INR',
            webhookConfigured: Boolean(this.getConfigValue('RAZORPAY_WEBHOOK_SECRET')),
        };
    }
    verifyHmacSha256(payload, secret, receivedSignature) {
        if (!secret || !receivedSignature)
            return false;
        const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
        const expectedBuf = Buffer.from(expected, 'utf8');
        const receivedBuf = Buffer.from(receivedSignature.trim(), 'utf8');
        if (expectedBuf.length !== receivedBuf.length) {
            return false;
        }
        return crypto.timingSafeEqual(expectedBuf, receivedBuf);
    }
    async resolveDbPropertyId(propertyId) {
        if (!propertyId || !this.prisma?.isConnected)
            return null;
        const propExists = await this.prisma.property
            .findUnique({ where: { id: propertyId }, select: { id: true } })
            .catch(() => null);
        return propExists ? propertyId : null;
    }
    async resolveTargetUserId(userId, phone) {
        if (userId)
            return userId;
        if (!phone || !this.prisma?.isConnected)
            return undefined;
        const found = await this.prisma.user
            .findFirst({
            where: {
                OR: [
                    { phone },
                    { phone: phone.replace(/^\+91/, '') },
                    { phone: `+91${phone.replace(/^\+91/, '')}` },
                ],
            },
        })
            .catch(() => null);
        return found?.id;
    }
    async createOrder(dto, userId) {
        if (!dto.amount || dto.amount <= 0) {
            throw new BadRequestException('Payment amount must be greater than zero');
        }
        const { keyId, mode } = this.getPublicConfig();
        const keySecret = this.getConfigValue('RAZORPAY_KEY_SECRET');
        const amountInPaise = Math.round(Number(dto.amount) * 100);
        const receipt = `sp_rcpt_${Date.now()}`;
        let orderId = `order_sp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        let orderSource = 'local_test';
        if (mode !== 'simulation' && keySecret && (process.env.NODE_ENV || '').toLowerCase() !== 'test') {
            try {
                const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
                const response = await fetch('https://api.razorpay.com/v1/orders', {
                    method: 'POST',
                    headers: {
                        Authorization: `Basic ${auth}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        amount: amountInPaise,
                        currency: 'INR',
                        receipt,
                        notes: {
                            purpose: dto.purpose,
                            propertyId: dto.propertyId || '',
                            customerName: dto.customerName,
                            customerPhone: dto.customerPhone,
                            userId: userId || '',
                        },
                    }),
                    signal: AbortSignal.timeout(5000),
                });
                if (response.ok) {
                    const rzpOrder = await response.json();
                    if (rzpOrder?.id) {
                        orderId = rzpOrder.id;
                        orderSource = 'razorpay_api';
                    }
                }
                else {
                    const errText = await response.text().catch(() => '');
                    this.logger.warn(`Razorpay Orders API returned ${response.status}; using local test order (${errText.slice(0, 120)})`);
                }
            }
            catch (err) {
                this.logger.warn(`Razorpay Orders API unreachable (${err?.message}); using local test order`);
            }
        }
        this.logger.log(`Created payment order ${orderId} [${mode}/${orderSource}] for ₹${dto.amount} (${dto.purpose})`);
        return {
            success: true,
            orderId,
            razorpayOrderId: orderId,
            receipt,
            amount: dto.amount,
            amountInPaise,
            currency: 'INR',
            purpose: dto.purpose,
            propertyId: dto.propertyId,
            customerName: dto.customerName,
            customerPhone: dto.customerPhone,
            customerEmail: dto.customerEmail,
            gateway: dto.gatewayMethod || 'UPI',
            keyId,
            mode,
            orderSource,
        };
    }
    async dispatchPaymentSideEffects(params) {
        const { targetUserId, customerEmail, customerName, txnId, amount, purpose, status, failureReason, } = params;
        const runEmailJob = async () => {
            if (status !== 'SUCCESS')
                return;
            let emailToSend = customerEmail;
            if (!emailToSend && targetUserId && this.prisma?.isConnected) {
                const u = await this.prisma.user
                    .findUnique({ where: { id: targetUserId } })
                    .catch(() => null);
                emailToSend = u?.email;
            }
            if (emailToSend) {
                await this.emailService.sendPaymentConfirmation(emailToSend, {
                    txnId,
                    amount,
                    purpose,
                    customerName,
                });
            }
            const businessEmail = process.env.BUSINESS_NOTIFICATION_EMAIL || 'seedhaproperties@gmail.com';
            if (businessEmail && emailToSend?.toLowerCase() !== businessEmail.toLowerCase()) {
                await this.emailService.sendPaymentConfirmation(businessEmail, {
                    txnId,
                    amount,
                    purpose: `${purpose} (Status: ${status})`,
                    customerName,
                });
            }
        };
        const runNotificationJob = async () => {
            if (!this.notificationService || !targetUserId)
                return;
            if (status === 'SUCCESS' || status === 'FAILED') {
                await this.notificationService.sendPaymentNotification(targetUserId, amount, purpose, status, txnId, failureReason);
            }
            else {
                this.notificationService.recordNotification({
                    userId: targetUserId,
                    type: 'loan',
                    title: 'Payment Cancelled',
                    body: `Your payment of ₹${amount.toLocaleString('en-IN')} for ${purpose} was cancelled.`,
                    screen: 'payments',
                    params: { txnId, status: 'CANCELLED' },
                });
            }
        };
        if (this.notificationQueue) {
            await this.notificationQueue.enqueue('payment-email', { txnId }, runEmailJob);
            await this.notificationQueue.enqueue('payment-notification', { txnId }, runNotificationJob);
        }
        else {
            runEmailJob().catch((e) => this.logger.warn(`Payment email error: ${e?.message}`));
            runNotificationJob().catch((e) => this.logger.warn(`Payment push notification notice: ${e?.message}`));
        }
    }
    async verifyPayment(dto, userId) {
        const requestedStatus = dto.status || 'SUCCESS';
        const txnId = dto.paymentTxnId || `txn_sp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const keySecret = this.getConfigValue('RAZORPAY_KEY_SECRET');
        let signatureVerified = false;
        let finalStatus = requestedStatus;
        let failureReason = dto.failureReason;
        if (requestedStatus === 'SUCCESS' && dto.signature && keySecret) {
            const signedPayload = `${dto.orderId}|${txnId}`;
            signatureVerified = this.verifyHmacSha256(signedPayload, keySecret, dto.signature);
            if (!signatureVerified) {
                finalStatus = 'FAILED';
                failureReason = 'Invalid Razorpay payment signature';
            }
        }
        try {
            const targetUserId = await this.resolveTargetUserId(userId, dto.customerPhone);
            const validDbPropertyId = await this.resolveDbPropertyId(dto.propertyId);
            const metadata = JSON.stringify({
                orderId: dto.orderId,
                propertyIdRef: dto.propertyId || null,
                signatureVerified,
                failureReason: failureReason || null,
                updatedAt: new Date().toISOString(),
            });
            let record = null;
            if (this.prisma?.isConnected) {
                const existing = await this.prisma.paymentTransaction
                    .findFirst({ where: { gatewayTxnId: txnId } })
                    .catch(() => null);
                if (existing) {
                    record = await this.prisma.paymentTransaction.update({
                        where: { id: existing.id },
                        data: {
                            paymentStatus: finalStatus,
                            metadata,
                        },
                    });
                }
                else {
                    record = await this.prisma.paymentTransaction.create({
                        data: {
                            userId: targetUserId,
                            propertyId: validDbPropertyId,
                            amount: dto.amount,
                            purpose: dto.purpose,
                            gateway: dto.gatewayMethod || 'RAZORPAY',
                            gatewayTxnId: txnId,
                            paymentStatus: finalStatus,
                            customerName: dto.customerName,
                            customerPhone: dto.customerPhone,
                            metadata,
                        },
                    });
                }
            }
            else {
                record = {
                    id: `pay_mem_${Date.now()}`,
                    userId: targetUserId,
                    propertyId: validDbPropertyId,
                    amount: dto.amount,
                    purpose: dto.purpose,
                    gateway: dto.gatewayMethod || 'RAZORPAY',
                    gatewayTxnId: txnId,
                    paymentStatus: finalStatus,
                    customerName: dto.customerName,
                    customerPhone: dto.customerPhone,
                    createdAt: new Date(),
                };
            }
            if (finalStatus === 'FAILED' && failureReason === 'Invalid Razorpay payment signature') {
                this.logger.warn(`❌ Rejected payment ${txnId} due to signature mismatch`);
                throw new BadRequestException('Invalid Razorpay payment signature');
            }
            this.logger.log(`💳 Payment [${finalStatus}] saved: ${record.id} (Txn: ${txnId}, ₹${dto.amount})`);
            await this.dispatchPaymentSideEffects({
                targetUserId,
                customerEmail: dto.customerEmail,
                customerName: dto.customerName,
                txnId,
                amount: dto.amount,
                purpose: dto.purpose,
                status: finalStatus,
                failureReason,
            });
            return {
                success: finalStatus === 'SUCCESS',
                message: finalStatus === 'SUCCESS'
                    ? 'Payment verified and transaction recorded successfully'
                    : `Payment marked as ${finalStatus}`,
                signatureVerified,
                transaction: {
                    id: record.id,
                    referenceId: txnId,
                    orderId: dto.orderId,
                    amount: record.amount,
                    purpose: record.purpose,
                    propertyId: record.propertyId,
                    status: finalStatus,
                    paidAt: record.createdAt,
                    customerName: record.customerName,
                    customerPhone: record.customerPhone,
                },
            };
        }
        catch (err) {
            if (err instanceof BadRequestException)
                throw err;
            this.logger.error(`Failed to record payment transaction: ${err.message}`);
            throw new BadRequestException(`Payment recording failed: ${err.message}`);
        }
    }
    async cancelPayment(dto, userId) {
        return this.verifyPayment({
            ...dto,
            status: 'CANCELLED',
            failureReason: dto.failureReason || 'Cancelled by user during checkout',
        }, userId);
    }
    async getMyTransactions(userId, phone) {
        try {
            const records = await this.prisma.paymentTransaction.findMany({
                where: {
                    OR: [
                        ...(userId ? [{ userId }] : []),
                        ...(phone ? [{ customerPhone: phone }] : []),
                    ],
                },
                include: {
                    property: {
                        select: {
                            id: true,
                            title: true,
                            location: true,
                            city: true,
                            images: true,
                            priceLabel: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
            });
            return records.map((r) => ({
                id: r.id,
                referenceId: r.gatewayTxnId,
                amount: r.amount,
                amountLabel: `₹${r.amount.toLocaleString('en-IN')}`,
                purpose: r.purpose,
                status: r.paymentStatus,
                dateTime: r.createdAt.toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                }),
                paidTo: 'Seedha Properties',
                customerName: r.customerName,
                customerPhone: r.customerPhone,
                property: r.property,
            }));
        }
        catch {
            return [];
        }
    }
    async getAllTransactions() {
        try {
            const records = await this.prisma.paymentTransaction.findMany({
                include: {
                    user: {
                        select: { id: true, name: true, email: true, phone: true },
                    },
                    property: {
                        select: { id: true, title: true, location: true, city: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
            });
            return records.map((r) => ({
                id: r.id,
                referenceId: r.gatewayTxnId,
                amount: r.amount,
                amountLabel: `₹${r.amount.toLocaleString('en-IN')}`,
                purpose: r.purpose,
                status: r.paymentStatus,
                gateway: r.gateway,
                customerName: r.customerName,
                customerPhone: r.customerPhone,
                createdAt: r.createdAt,
                user: r.user,
                property: r.property,
            }));
        }
        catch {
            return [];
        }
    }
    async handleWebhook(payload, signature, rawBody) {
        const webhookSecret = this.getConfigValue('RAZORPAY_WEBHOOK_SECRET');
        const isProduction = this.getConfigValue('NODE_ENV').toLowerCase() === 'production';
        if (webhookSecret && (signature || isProduction)) {
            const payloadToSign = rawBody || (typeof payload === 'string' ? payload : JSON.stringify(payload));
            const isValid = signature
                ? this.verifyHmacSha256(payloadToSign, webhookSecret, signature)
                : false;
            if (!isValid) {
                this.logger.warn('[Razorpay Webhook] Invalid webhook signature rejected');
                throw new UnauthorizedException('Invalid Razorpay webhook signature');
            }
        }
        const event = payload?.event || '';
        this.logger.log(`[Razorpay Webhook] Event received: ${event}`);
        let status = 'SUCCESS';
        if (event === 'payment.failed' || event === 'order.failed') {
            status = 'FAILED';
        }
        else if (event === 'payment.cancelled' || event === 'order.cancelled') {
            status = 'CANCELLED';
        }
        else if (event === 'refund.created' ||
            event === 'refund.processed' ||
            event === 'payment.refunded') {
            status = 'REFUNDED';
        }
        const paymentEntity = payload?.payload?.payment?.entity;
        const orderEntity = payload?.payload?.order?.entity;
        if (paymentEntity) {
            const paymentId = paymentEntity.id;
            const orderId = paymentEntity.order_id;
            const amount = paymentEntity.amount ? paymentEntity.amount / 100 : 0;
            const contact = paymentEntity.contact || '';
            const email = paymentEntity.email;
            const purpose = paymentEntity.notes?.purpose || 'Platform Payment';
            const propertyIdRef = paymentEntity.notes?.propertyId || null;
            try {
                const validDbPropertyId = await this.resolveDbPropertyId(propertyIdRef);
                const targetUserId = await this.resolveTargetUserId(paymentEntity.notes?.userId, contact);
                const existing = await this.prisma.paymentTransaction.findFirst({
                    where: { gatewayTxnId: paymentId },
                });
                if (!existing) {
                    await this.prisma.paymentTransaction.create({
                        data: {
                            userId: targetUserId,
                            propertyId: validDbPropertyId,
                            amount,
                            purpose,
                            gateway: 'RAZORPAY',
                            gatewayTxnId: paymentId,
                            paymentStatus: status,
                            customerName: paymentEntity.notes?.customerName || contact || 'Verified Customer',
                            customerPhone: contact || 'N/A',
                            metadata: JSON.stringify({
                                orderId,
                                email,
                                propertyIdRef,
                                rawEvent: event,
                                capturedAt: new Date().toISOString(),
                                failureReason: paymentEntity.error_description || null,
                            }),
                        },
                    });
                    this.logger.log(`[Razorpay Webhook] ✅ Transaction ${paymentId} recorded as ${status} for ₹${amount}`);
                    if (status === 'SUCCESS' || status === 'FAILED' || status === 'CANCELLED') {
                        await this.dispatchPaymentSideEffects({
                            targetUserId,
                            customerEmail: email,
                            customerName: paymentEntity.notes?.customerName || 'Verified Customer',
                            txnId: paymentId,
                            amount,
                            purpose,
                            status,
                            failureReason: paymentEntity.error_description,
                        });
                    }
                }
                else if (existing.paymentStatus !== status) {
                    await this.prisma.paymentTransaction.update({
                        where: { id: existing.id },
                        data: {
                            paymentStatus: status,
                            metadata: JSON.stringify({
                                ...JSON.parse(existing.metadata || '{}'),
                                updatedByEvent: event,
                                failureReason: paymentEntity.error_description || null,
                                updatedAt: new Date().toISOString(),
                            }),
                        },
                    });
                    this.logger.log(`[Razorpay Webhook] 🔄 Updated transaction ${existing.id} status to ${status}`);
                }
            }
            catch (dbErr) {
                this.logger.error(`[Razorpay Webhook] DB recording error: ${dbErr?.message}`);
            }
        }
        else if (orderEntity && status === 'CANCELLED') {
            const orderId = orderEntity.id;
            const amount = orderEntity.amount ? orderEntity.amount / 100 : 0;
            try {
                const existingByOrder = await this.prisma.paymentTransaction.findFirst({
                    where: { metadata: { contains: orderId } },
                });
                if (existingByOrder) {
                    await this.prisma.paymentTransaction.update({
                        where: { id: existingByOrder.id },
                        data: { paymentStatus: 'CANCELLED' },
                    });
                }
                else {
                    await this.prisma.paymentTransaction.create({
                        data: {
                            amount,
                            purpose: orderEntity.notes?.purpose || 'Platform Payment',
                            gateway: 'RAZORPAY',
                            gatewayTxnId: orderId,
                            paymentStatus: 'CANCELLED',
                            customerName: orderEntity.notes?.customerName || 'Customer',
                            customerPhone: orderEntity.notes?.customerPhone || 'N/A',
                            metadata: JSON.stringify({ orderId, rawEvent: event }),
                        },
                    });
                }
            }
            catch (dbErr) {
                this.logger.error(`[Razorpay Webhook] Order cancel DB notice: ${dbErr?.message}`);
            }
        }
        const refundEntity = payload?.payload?.refund?.entity;
        if (refundEntity?.payment_id) {
            try {
                await this.prisma.paymentTransaction.updateMany({
                    where: { gatewayTxnId: refundEntity.payment_id },
                    data: { paymentStatus: 'REFUNDED' },
                });
                this.logger.log(`[Razorpay Webhook] ↩️ Marked payment ${refundEntity.payment_id} as REFUNDED`);
            }
            catch (dbErr) {
                this.logger.error(`[Razorpay Webhook] Refund update error: ${dbErr?.message}`);
            }
        }
        return { status: 'ok', received: true, event, paymentStatus: status };
    }
    async processRefund(transactionId, reason) {
        try {
            const record = await this.prisma.paymentTransaction.findUnique({
                where: { id: transactionId },
            });
            if (!record) {
                throw new BadRequestException('Transaction record not found');
            }
            if (record.paymentStatus === 'REFUNDED') {
                return {
                    success: true,
                    message: 'Transaction already marked as refunded',
                    transaction: record,
                };
            }
            const updated = await this.prisma.paymentTransaction.update({
                where: { id: transactionId },
                data: {
                    paymentStatus: 'REFUNDED',
                    metadata: JSON.stringify({
                        ...JSON.parse(record.metadata || '{}'),
                        refundReason: reason || 'Customer cancellation / Refund Guarantee',
                        refundedAt: new Date().toISOString(),
                    }),
                },
            });
            this.logger.log(`[Refund] Processed refund for ${transactionId} (₹${record.amount})`);
            return {
                success: true,
                message: 'Refund recorded and processed successfully',
                transaction: updated,
            };
        }
        catch (err) {
            this.logger.error(`Failed to process refund: ${err.message}`);
            throw new BadRequestException(`Refund processing failed: ${err.message}`);
        }
    }
    getTermsAndConditions() {
        return {
            title: 'Seedha Properties - Payment Gateway Terms & Conditions',
            lastUpdated: 'November 2026',
            sections: [
                {
                    heading: '1. Secure Transactions & Escrow Protocol',
                    content: 'All payments made through Seedha Properties (including Owner Background Verification fees, Rental Agreement processing, and Token bookings) are secured by 256-bit SSL encryption. Funds are held in certified escrow accounts until service fulfillment.',
                },
                {
                    heading: '2. 100% Refund Guarantee',
                    content: 'If an Owner Verification report cannot be completed within 24 business hours, or if property data cannot be verified, the paid amount (₹799) is automatically refunded back to the original source within 3-5 business days.',
                },
                {
                    heading: '3. Payment Modes Accepted',
                    content: 'We support all major payment gateways including UPI (Google Pay, PhonePe, Paytm, BHIM), Credit/Debit Cards (RuPay, Visa, Mastercard), and NetBanking across all scheduled commercial banks.',
                },
                {
                    heading: '4. Dispute Resolution',
                    content: 'For payment failures, double deductions, or transaction disputes, contact Seedha Grievance Desk at support@seedhaproperties.com or call +91 91544 75498.',
                },
            ],
        };
    }
};
PaymentsService = PaymentsService_1 = __decorate([
    Injectable(),
    __param(2, Optional()),
    __param(3, Optional()),
    __param(4, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        EmailService,
        FirebaseNotificationService,
        ConfigService,
        NotificationQueueService])
], PaymentsService);
export { PaymentsService };
//# sourceMappingURL=payments.service.js.map