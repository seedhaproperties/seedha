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
var ChatService_1;
import { Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { FirebaseNotificationService } from '../firebase-notification/firebase-notification.service.js';
import { EventsGateway } from '../events/events.gateway.js';
import { mockDb, } from '../../common/mock-db.js';
const PHOTO_TAG_REGEX = /\[\[PHOTO:(.*?)\]\]/s;
const REF_TAG_PREFIX = '|ref:';
let ChatService = ChatService_1 = class ChatService {
    prisma;
    emailService;
    notificationService;
    eventsGateway;
    logger = new Logger(ChatService_1.name);
    constructor(prisma, emailService, notificationService, eventsGateway) {
        this.prisma = prisma;
        this.emailService = emailService;
        this.notificationService = notificationService;
        this.eventsGateway = eventsGateway;
    }
    encodeMessageText(text, imageUrl) {
        const clean = (text || '').trim();
        if (!imageUrl)
            return clean;
        const tag = `[[PHOTO:${imageUrl}]]`;
        return clean ? `${clean}\n${tag}` : tag;
    }
    decodeMessageText(raw) {
        const match = (raw || '').match(PHOTO_TAG_REGEX);
        if (!match) {
            return { text: raw || '' };
        }
        const imageUrl = match[1]?.trim() || undefined;
        const text = (raw || '').replace(PHOTO_TAG_REGEX, '').trim();
        return { text, imageUrl };
    }
    stripRefTag(ownerPhone) {
        const idx = (ownerPhone || '').indexOf(REF_TAG_PREFIX);
        return idx >= 0 ? ownerPhone.slice(0, idx) : ownerPhone;
    }
    buildOwnerPhoneWithRef(ownerPhone, propertyId, hasDbProperty) {
        const cleanPhone = this.stripRefTag(ownerPhone || '+91 98765 43210');
        return hasDbProperty ? cleanPhone : `${cleanPhone}${REF_TAG_PREFIX}${propertyId}`;
    }
    mapMessageRecord(m) {
        const decoded = this.decodeMessageText(m.text || m.message || '');
        const imageUrl = m.imageUrl || decoded.imageUrl;
        return {
            id: m.id,
            text: decoded.text,
            message: decoded.text,
            imageUrl,
            from: m.senderType === 'OWNER' ? 'owner' : 'user',
            senderType: m.senderType,
            senderRole: m.senderType === 'OWNER' ? 'OWNER' : 'CUSTOMER',
            senderName: m.senderName,
            createdAt: m.createdAt,
            isPaymentPrompt: Boolean(m.isPaymentPrompt),
            paymentAmount: m.paymentAmount ?? undefined,
            paymentStatus: m.paymentStatus ?? undefined,
            paymentTxnId: m.paymentTxnId ?? undefined,
        };
    }
    normalizeUserId(userId) {
        return (userId && userId.trim()) || 'user_guest_default';
    }
    findOrCreateMemoryConversation(propertyId, userId, ownerName, ownerPhone, propertyTitle) {
        let conv = mockDb.chatConversations.find((c) => c.propertyId === propertyId && c.userId === userId);
        if (!conv) {
            const now = new Date().toISOString();
            conv = {
                id: `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                propertyId,
                userId,
                ownerName: ownerName || 'Property Owner',
                ownerPhone: this.stripRefTag(ownerPhone || '+91 98765 43210'),
                propertyTitle,
                isUnlocked: false,
                messages: [],
                createdAt: now,
                updatedAt: now,
            };
            mockDb.chatConversations.push(conv);
        }
        else if (propertyTitle && !conv.propertyTitle) {
            conv.propertyTitle = propertyTitle;
        }
        return conv;
    }
    async findDbConversation(propertyId, userId) {
        if (!this.prisma.isConnected)
            return null;
        const refSuffix = `${REF_TAG_PREFIX}${propertyId}`;
        return this.prisma.chatConversation.findFirst({
            where: {
                AND: [
                    {
                        OR: [
                            { propertyId },
                            { ownerPhone: { endsWith: refSuffix } },
                        ],
                    },
                    ...(userId ? [{ userId }] : []),
                ],
            },
            include: {
                messages: { orderBy: { createdAt: 'asc' } },
                property: {
                    select: {
                        id: true,
                        title: true,
                        location: true,
                        city: true,
                        priceLabel: true,
                        images: true,
                        ownerName: true,
                        ownerPhone: true,
                    },
                },
            },
        });
    }
    async ensureDbConversation(propertyId, userId, ownerName, ownerPhone) {
        const existing = await this.findDbConversation(propertyId, userId);
        if (existing)
            return existing;
        const propExists = await this.prisma.property
            .findUnique({ where: { id: propertyId }, select: { id: true } })
            .catch(() => null);
        const hasDbProperty = Boolean(propExists);
        return this.prisma.chatConversation.create({
            data: {
                propertyId: hasDbProperty ? propertyId : null,
                userId,
                ownerName,
                ownerPhone: this.buildOwnerPhoneWithRef(ownerPhone, propertyId, hasDbProperty),
            },
            include: {
                messages: { orderBy: { createdAt: 'asc' } },
            },
        });
    }
    generateOwnerReply(messageText, hasImage, isFlatmate) {
        if (hasImage && (!messageText || messageText.includes('Shared a property photo'))) {
            return {
                text: 'Thank you for sharing the photo! I have received it and will get back to you shortly.',
                isPaymentPrompt: false,
                paymentAmount: null,
            };
        }
        const lower = messageText.toLowerCase();
        if (lower.includes('negotiable') || lower.includes('price') || lower.includes('cost')) {
            return {
                text: isFlatmate
                    ? 'We can discuss the monthly rent and deposit split when you drop by to see the room!'
                    : 'The listed price is our best offer, though we can discuss flexible terms for furnishing or registration.',
                isPaymentPrompt: false,
                paymentAmount: null,
            };
        }
        if (lower.includes('token') || lower.includes('book') || lower.includes('pay') || lower.includes('advance')) {
            return {
                text: 'Sure! You can reserve this property by paying a secure token advance through Seedha Properties escrow.',
                isPaymentPrompt: true,
                paymentAmount: 2000,
            };
        }
        if (lower.includes('visit') || lower.includes('tomorrow') || lower.includes('today') || lower.includes('sunday')) {
            return {
                text: 'Yes, you can schedule a visit between 10:00 AM and 6:00 PM. Let me know what slot works best for you.',
                isPaymentPrompt: false,
                paymentAmount: null,
            };
        }
        if (lower.includes('available') || lower.includes('still')) {
            return {
                text: isFlatmate
                    ? 'Yes, the room is still available! You are welcome to come by and check the space.'
                    : 'Yes, this property is currently available. Would you like to schedule a visit or reserve it?',
                isPaymentPrompt: false,
                paymentAmount: null,
            };
        }
        if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
            return {
                text: 'Hello! Glad to connect with you regarding the property. How can I help you today?',
                isPaymentPrompt: false,
                paymentAmount: null,
            };
        }
        return {
            text: isFlatmate
                ? 'Thanks for reaching out! Happy to share more details about the room and house rules.'
                : 'Thank you for your message! I have noted your enquiry and will assist you right away.',
            isPaymentPrompt: false,
            paymentAmount: null,
        };
    }
    dispatchNotifications(propertyId, senderName, messageText, fallbackPhone) {
        if (!this.prisma.isConnected || !propertyId)
            return;
        (async () => {
            try {
                const prop = await this.prisma.property.findUnique({
                    where: { id: propertyId },
                    include: { owner: true },
                });
                if (!prop)
                    return;
                const ownerEmail = prop.owner?.email || process.env.SMTP_USER;
                if (ownerEmail) {
                    await this.emailService.sendPropertyEnquiry(ownerEmail, {
                        propertyTitle: prop.title || `Property #${propertyId}`,
                        customerName: senderName,
                        customerPhone: fallbackPhone,
                        message: messageText,
                    });
                }
                const ownerId = prop.ownerId || prop.owner?.id;
                if (ownerId) {
                    await this.notificationService.sendPropertyEnquiryNotification(ownerId, prop.title || 'Your Property', senderName, messageText, propertyId);
                }
            }
            catch (mailErr) {
                this.logger.warn(`Property enquiry notification notice: ${mailErr?.message}`);
            }
        })();
    }
    async sendMessage(dto, userId) {
        const targetUserId = this.normalizeUserId(userId || dto.userId);
        const ownerName = dto.ownerName || 'Property Owner';
        const ownerPhone = dto.ownerPhone || '+91 98765 43210';
        const rawText = (dto.text || dto.message || '').trim();
        const hasImage = Boolean(dto.imageUrl);
        const senderName = dto.senderName || 'Customer';
        const senderType = (dto.senderType ||
            (dto.senderRole === 'CUSTOMER' ? 'USER' : dto.senderRole) ||
            'USER').toUpperCase();
        if (!rawText && !hasImage) {
            return { success: false, error: 'Message cannot be empty' };
        }
        const encodedText = this.encodeMessageText(rawText, dto.imageUrl);
        const isFlatmate = dto.propertyId.startsWith('fm-');
        let conversationId = '';
        let userMsgMapped;
        let ownerReplyMapped = null;
        const memConv = this.findOrCreateMemoryConversation(dto.propertyId, targetUserId, ownerName, ownerPhone, dto.propertyTitle);
        conversationId = memConv.id;
        const memUserMsg = {
            id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            conversationId: memConv.id,
            senderId: targetUserId,
            senderName,
            senderType,
            text: rawText,
            imageUrl: dto.imageUrl || null,
            isPaymentPrompt: Boolean(dto.isPaymentPrompt),
            paymentAmount: dto.paymentAmount || null,
            paymentStatus: dto.paymentStatus || (dto.isPaymentPrompt ? 'PENDING' : null),
            paymentTxnId: dto.paymentTxnId || null,
            createdAt: new Date().toISOString(),
        };
        let savedToDb = false;
        if (this.prisma.isConnected) {
            try {
                const dbConv = await this.ensureDbConversation(dto.propertyId, targetUserId, ownerName, ownerPhone);
                conversationId = dbConv.id;
                const savedDbMsg = await this.prisma.chatMessage.create({
                    data: {
                        conversationId: dbConv.id,
                        senderId: targetUserId,
                        senderName,
                        senderType,
                        text: encodedText,
                        isPaymentPrompt: Boolean(dto.isPaymentPrompt),
                        paymentAmount: dto.paymentAmount || null,
                        paymentStatus: dto.paymentStatus || (dto.isPaymentPrompt ? 'PENDING' : null),
                    },
                });
                userMsgMapped = this.mapMessageRecord(savedDbMsg);
                memUserMsg.id = savedDbMsg.id;
                memUserMsg.createdAt = savedDbMsg.createdAt.toISOString();
                savedToDb = true;
                if (senderType === 'USER') {
                    this.dispatchNotifications(dto.propertyId, senderName, rawText || 'Shared a photo', ownerPhone);
                }
                const isSystemNotice = rawText.startsWith('[System]');
                if (senderType === 'USER' && !isSystemNotice) {
                    const replySpec = this.generateOwnerReply(rawText, hasImage, isFlatmate);
                    const savedOwnerReply = await this.prisma.chatMessage.create({
                        data: {
                            conversationId: dbConv.id,
                            senderId: `owner_${dbConv.id}`,
                            senderName: ownerName,
                            senderType: 'OWNER',
                            text: replySpec.text,
                            isPaymentPrompt: replySpec.isPaymentPrompt,
                            paymentAmount: replySpec.paymentAmount,
                            paymentStatus: replySpec.isPaymentPrompt ? 'PENDING' : null,
                        },
                    });
                    ownerReplyMapped = this.mapMessageRecord(savedOwnerReply);
                    memConv.messages.push(memUserMsg, {
                        id: savedOwnerReply.id,
                        conversationId: dbConv.id,
                        senderId: `owner_${dbConv.id}`,
                        senderName: ownerName,
                        senderType: 'OWNER',
                        text: replySpec.text,
                        isPaymentPrompt: replySpec.isPaymentPrompt,
                        paymentAmount: replySpec.paymentAmount,
                        paymentStatus: replySpec.isPaymentPrompt ? 'PENDING' : null,
                        createdAt: savedOwnerReply.createdAt.toISOString(),
                    });
                }
                else {
                    memConv.messages.push(memUserMsg);
                }
            }
            catch (err) {
                this.logger.warn(`DB chat save notice, continuing with resilient store: ${err?.message}`);
            }
        }
        if (!savedToDb) {
            memConv.messages.push(memUserMsg);
            userMsgMapped = this.mapMessageRecord(memUserMsg);
            const isSystemNotice = rawText.startsWith('[System]');
            if (senderType === 'USER' && !isSystemNotice) {
                const replySpec = this.generateOwnerReply(rawText, hasImage, isFlatmate);
                const memReply = {
                    id: `msg_${Date.now() + 1}_${Math.random().toString(36).slice(2, 6)}`,
                    conversationId: memConv.id,
                    senderId: `owner_${memConv.id}`,
                    senderName: ownerName,
                    senderType: 'OWNER',
                    text: replySpec.text,
                    isPaymentPrompt: replySpec.isPaymentPrompt,
                    paymentAmount: replySpec.paymentAmount,
                    paymentStatus: replySpec.isPaymentPrompt ? 'PENDING' : null,
                    createdAt: new Date(Date.now() + 200).toISOString(),
                };
                memConv.messages.push(memReply);
                ownerReplyMapped = this.mapMessageRecord(memReply);
            }
        }
        memConv.updatedAt = new Date().toISOString();
        mockDb.saveToDisk();
        this.logger.log(`💬 Chat saved [${dto.propertyId}] (${savedToDb ? 'PostgreSQL' : 'Store'}): "${(rawText || '[Photo]').slice(0, 32)}"`);
        if (userMsgMapped) {
            this.eventsGateway?.emitChatMessage({
                propertyId: dto.propertyId,
                userId: targetUserId,
                conversationId,
                message: userMsgMapped,
            });
        }
        if (ownerReplyMapped) {
            this.eventsGateway?.emitChatMessage({
                propertyId: dto.propertyId,
                userId: targetUserId,
                conversationId,
                message: ownerReplyMapped,
            });
        }
        return {
            success: true,
            conversationId,
            userMessage: userMsgMapped,
            ownerReply: ownerReplyMapped,
        };
    }
    async unlockChat(dto, userId) {
        const targetUserId = this.normalizeUserId(userId || dto.userId);
        const amount = dto.amount ?? 99;
        const txnId = dto.paymentTxnId || `TXN_UNLOCK_${Date.now()}`;
        const ownerName = dto.ownerName || 'Property Owner';
        const ownerPhone = dto.ownerPhone || '+91 98765 43210';
        const memConv = this.findOrCreateMemoryConversation(dto.propertyId, targetUserId, ownerName, ownerPhone, dto.propertyTitle);
        memConv.isUnlocked = true;
        memConv.paidTxnId = txnId;
        const existingUnlock = mockDb.chatUnlocks.find((u) => u.propertyId === dto.propertyId && u.userId === targetUserId);
        if (!existingUnlock) {
            mockDb.chatUnlocks.push({
                id: `unlock_${Date.now()}`,
                propertyId: dto.propertyId,
                userId: targetUserId,
                amount,
                gatewayTxnId: txnId,
                purpose: 'Direct Owner Chat & Contact Unlock',
                createdAt: new Date().toISOString(),
            });
        }
        const unlockNoticeText = `[System] Chat unlocked · ₹${amount} paid`;
        const sendResult = await this.sendMessage({
            propertyId: dto.propertyId,
            userId: targetUserId,
            ownerName,
            ownerPhone,
            senderName: dto.senderName || 'Customer',
            senderType: 'SYSTEM',
            text: unlockNoticeText,
        }, targetUserId);
        mockDb.saveToDisk();
        this.eventsGateway?.emitChatMessage({
            propertyId: dto.propertyId,
            userId: targetUserId,
            conversationId: memConv.id,
            isUnlocked: true,
        });
        return {
            success: true,
            isUnlocked: true,
            unlockFee: amount,
            paidTxnId: txnId,
            systemMessage: sendResult.userMessage,
        };
    }
    async markPaymentCompleted(dto, userId) {
        const targetUserId = this.normalizeUserId(userId || dto.userId);
        const txnId = dto.paymentTxnId || `TXN_TOKEN_${Date.now()}`;
        const amount = dto.amount || 2000;
        const memConv = mockDb.chatConversations.find((c) => c.propertyId === dto.propertyId && c.userId === targetUserId);
        if (memConv) {
            for (const m of memConv.messages) {
                if ((dto.messageId && m.id === dto.messageId) || (m.isPaymentPrompt && m.paymentStatus !== 'COMPLETED')) {
                    m.paymentStatus = 'COMPLETED';
                    m.paymentTxnId = txnId;
                }
            }
            mockDb.saveToDisk();
        }
        if (this.prisma.isConnected) {
            try {
                const dbConv = await this.findDbConversation(dto.propertyId, targetUserId);
                if (dbConv) {
                    await this.prisma.chatMessage.updateMany({
                        where: {
                            conversationId: dbConv.id,
                            isPaymentPrompt: true,
                            ...(dto.messageId ? { id: dto.messageId } : {}),
                        },
                        data: { paymentStatus: 'COMPLETED' },
                    });
                }
            }
            catch (err) {
                this.logger.warn(`Failed marking DB chat payment prompt completed: ${err?.message}`);
            }
        }
        return {
            success: true,
            paymentStatus: 'COMPLETED',
            paymentTxnId: txnId,
            amount,
        };
    }
    async getConversation(propertyId, userId) {
        const targetUserId = userId ? this.normalizeUserId(userId) : undefined;
        const status = await this.getChatStatus(propertyId, targetUserId);
        if (this.prisma.isConnected) {
            try {
                const dbConv = await this.findDbConversation(propertyId, targetUserId);
                if (dbConv && dbConv.messages.length > 0) {
                    return {
                        id: dbConv.id,
                        propertyId,
                        userId: dbConv.userId,
                        ownerName: dbConv.ownerName,
                        ownerPhone: this.stripRefTag(dbConv.ownerPhone),
                        isUnlocked: status.isUnlocked,
                        property: dbConv.property,
                        messages: dbConv.messages.map((m) => this.mapMessageRecord(m)),
                    };
                }
            }
            catch {
            }
        }
        const memConv = mockDb.chatConversations.find((c) => c.propertyId === propertyId && (!targetUserId || c.userId === targetUserId));
        if (!memConv) {
            return null;
        }
        return {
            id: memConv.id,
            propertyId: memConv.propertyId,
            userId: memConv.userId,
            ownerName: memConv.ownerName,
            ownerPhone: memConv.ownerPhone,
            isUnlocked: status.isUnlocked || Boolean(memConv.isUnlocked),
            messages: memConv.messages.map((m) => this.mapMessageRecord(m)),
        };
    }
    async listConversations(userId) {
        const targetUserId = this.normalizeUserId(userId);
        const results = [];
        if (this.prisma.isConnected) {
            try {
                const dbConvs = await this.prisma.chatConversation.findMany({
                    where: { userId: targetUserId },
                    include: {
                        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
                        property: {
                            select: { id: true, title: true, location: true, priceLabel: true, images: true },
                        },
                    },
                    orderBy: { updatedAt: 'desc' },
                });
                for (const c of dbConvs) {
                    const refIdx = c.ownerPhone.indexOf(REF_TAG_PREFIX);
                    const resolvedPropId = c.propertyId || (refIdx >= 0 ? c.ownerPhone.slice(refIdx + REF_TAG_PREFIX.length) : '');
                    const lastMsg = c.messages[0] ? this.mapMessageRecord(c.messages[0]) : null;
                    results.push({
                        id: c.id,
                        propertyId: resolvedPropId,
                        ownerName: c.ownerName,
                        ownerPhone: this.stripRefTag(c.ownerPhone),
                        property: c.property,
                        lastMessage: lastMsg,
                        updatedAt: c.updatedAt,
                    });
                }
            }
            catch {
            }
        }
        for (const mc of mockDb.chatConversations) {
            if (mc.userId !== targetUserId)
                continue;
            if (results.some((r) => r.propertyId === mc.propertyId))
                continue;
            const last = mc.messages[mc.messages.length - 1];
            results.push({
                id: mc.id,
                propertyId: mc.propertyId,
                ownerName: mc.ownerName,
                ownerPhone: mc.ownerPhone,
                propertyTitle: mc.propertyTitle,
                lastMessage: last ? this.mapMessageRecord(last) : null,
                updatedAt: mc.updatedAt,
            });
        }
        return results;
    }
    async getChatStatus(propertyId, userId) {
        const unlockFee = 99;
        if (!propertyId) {
            return { isUnlocked: false, unlockFee };
        }
        const targetUserId = userId ? this.normalizeUserId(userId) : undefined;
        if (this.prisma.isConnected && targetUserId) {
            try {
                const payment = await this.prisma.paymentTransaction.findFirst({
                    where: {
                        userId: targetUserId,
                        paymentStatus: 'SUCCESS',
                        OR: [
                            { propertyId },
                            { metadata: { contains: propertyId } },
                        ],
                    },
                    orderBy: { createdAt: 'desc' },
                });
                if (payment) {
                    return {
                        isUnlocked: true,
                        unlockFee,
                        paidTxnId: payment.gatewayTxnId,
                        purpose: payment.purpose,
                    };
                }
            }
            catch {
            }
        }
        const localUnlock = mockDb.chatUnlocks.find((u) => u.propertyId === propertyId && (!targetUserId || u.userId === targetUserId));
        if (localUnlock) {
            return {
                isUnlocked: true,
                unlockFee,
                paidTxnId: localUnlock.gatewayTxnId,
                purpose: localUnlock.purpose,
            };
        }
        const localConv = mockDb.chatConversations.find((c) => c.propertyId === propertyId && (!targetUserId || c.userId === targetUserId) && c.isUnlocked);
        if (localConv) {
            return {
                isUnlocked: true,
                unlockFee,
                paidTxnId: localConv.paidTxnId,
                purpose: 'Direct Owner Chat & Contact Unlock',
            };
        }
        return {
            isUnlocked: false,
            unlockFee,
        };
    }
    async handleWebhook(dto) {
        this.logger.log(`📥 Incoming Chat Webhook received: [${dto.event}]`);
        return {
            success: true,
            receivedEvent: dto.event,
            timestamp: new Date().toISOString(),
        };
    }
};
ChatService = ChatService_1 = __decorate([
    Injectable(),
    __param(3, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        EmailService,
        FirebaseNotificationService,
        EventsGateway])
], ChatService);
export { ChatService };
//# sourceMappingURL=chat.service.js.map