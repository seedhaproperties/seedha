import { Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { FirebaseNotificationService } from '../firebase-notification/firebase-notification.service.js';
import { EventsGateway } from '../events/events.gateway.js';
import {
  mockDb,
  type ChatConversationRecord,
  type ChatMessageRecord,
} from '../../common/mock-db.js';
import {
  SendChatMessageDto,
  UnlockChatDto,
  MarkChatPaymentDto,
  ChatWebhookDto,
} from './chat.dto.js';

const PHOTO_TAG_REGEX = /\[\[PHOTO:(.*?)\]\]/s;
const REF_TAG_PREFIX = '|ref:';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly notificationService: FirebaseNotificationService,
    @Optional() private readonly eventsGateway?: EventsGateway,
  ) {}

  private encodeMessageText(text: string, imageUrl?: string): string {
    const clean = (text || '').trim();
    if (!imageUrl) return clean;
    const tag = `[[PHOTO:${imageUrl}]]`;
    return clean ? `${clean}\n${tag}` : tag;
  }

  private decodeMessageText(raw: string): { text: string; imageUrl?: string } {
    const match = (raw || '').match(PHOTO_TAG_REGEX);
    if (!match) {
      return { text: raw || '' };
    }
    const imageUrl = match[1]?.trim() || undefined;
    const text = (raw || '').replace(PHOTO_TAG_REGEX, '').trim();
    return { text, imageUrl };
  }

  private stripRefTag(ownerPhone: string): string {
    const idx = (ownerPhone || '').indexOf(REF_TAG_PREFIX);
    return idx >= 0 ? ownerPhone.slice(0, idx) : ownerPhone;
  }

  private buildOwnerPhoneWithRef(ownerPhone: string, propertyId: string, hasDbProperty: boolean): string {
    const cleanPhone = this.stripRefTag(ownerPhone || '+91 98765 43210');
    return hasDbProperty ? cleanPhone : `${cleanPhone}${REF_TAG_PREFIX}${propertyId}`;
  }

  private mapMessageRecord(m: any) {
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

  private normalizeUserId(userId?: string): string {
    return (userId && userId.trim()) || 'user_guest_default';
  }

  private findOrCreateMemoryConversation(
    propertyId: string,
    userId: string,
    ownerName: string,
    ownerPhone: string,
    propertyTitle?: string,
  ): ChatConversationRecord {
    let conv = mockDb.chatConversations.find(
      (c) => c.propertyId === propertyId && c.userId === userId,
    );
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
    } else if (propertyTitle && !conv.propertyTitle) {
      conv.propertyTitle = propertyTitle;
    }
    return conv;
  }

  private async findDbConversation(propertyId: string, userId?: string) {
    if (!this.prisma.isConnected) return null;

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

  private async ensureDbConversation(
    propertyId: string,
    userId: string,
    ownerName: string,
    ownerPhone: string,
  ) {
    const existing = await this.findDbConversation(propertyId, userId);
    if (existing) return existing;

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

  private generateOwnerReply(messageText: string, hasImage: boolean, isFlatmate: boolean): {
    text: string;
    isPaymentPrompt: boolean;
    paymentAmount: number | null;
  } {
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

  private dispatchNotifications(
    propertyId: string,
    senderName: string,
    messageText: string,
    fallbackPhone?: string,
  ) {
    if (!this.prisma.isConnected || !propertyId) return;
    (async () => {
      try {
        const prop = await this.prisma.property.findUnique({
          where: { id: propertyId },
          include: { owner: true },
        });
        if (!prop) return;

        const ownerEmail = prop.owner?.email || process.env.SMTP_USER;
        if (ownerEmail) {
          await this.emailService.sendPropertyEnquiry(ownerEmail, {
            propertyTitle: prop.title || `Property #${propertyId}`,
            customerName: senderName,
            customerPhone: fallbackPhone,
            message: messageText,
          });
        }

        const ownerId = prop.ownerId || (prop.owner as any)?.id;
        if (ownerId) {
          await this.notificationService.sendPropertyEnquiryNotification(
            ownerId,
            prop.title || 'Your Property',
            senderName,
            messageText,
            propertyId,
          );
        }
      } catch (mailErr: any) {
        this.logger.warn(`Property enquiry notification notice: ${mailErr?.message}`);
      }
    })();
  }

  async sendMessage(dto: SendChatMessageDto, userId?: string) {
    const targetUserId = this.normalizeUserId(userId || dto.userId);
    const ownerName = dto.ownerName || 'Property Owner';
    const ownerPhone = dto.ownerPhone || '+91 98765 43210';
    const rawText = (dto.text || dto.message || '').trim();
    const hasImage = Boolean(dto.imageUrl);
    const senderName = dto.senderName || 'Customer';
    const senderType = (
      dto.senderType ||
      (dto.senderRole === 'CUSTOMER' ? 'USER' : dto.senderRole) ||
      'USER'
    ).toUpperCase() as ChatMessageRecord['senderType'];

    if (!rawText && !hasImage) {
      return { success: false, error: 'Message cannot be empty' };
    }

    const encodedText = this.encodeMessageText(rawText, dto.imageUrl);
    const isFlatmate = dto.propertyId.startsWith('fm-');

    let conversationId = '';
    let userMsgMapped: any;
    let ownerReplyMapped: any = null;

    // 1. Always maintain local disk-backed store mirror for instant resilience
    const memConv = this.findOrCreateMemoryConversation(
      dto.propertyId,
      targetUserId,
      ownerName,
      ownerPhone,
      dto.propertyTitle,
    );
    conversationId = memConv.id;

    const memUserMsg: ChatMessageRecord = {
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

    // 2. Persist in PostgreSQL when connected
    let savedToDb = false;
    if (this.prisma.isConnected) {
      try {
        const dbConv = await this.ensureDbConversation(
          dto.propertyId,
          targetUserId,
          ownerName,
          ownerPhone,
        );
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
        } else {
          memConv.messages.push(memUserMsg);
        }
      } catch (err: any) {
        this.logger.warn(`DB chat save notice, continuing with resilient store: ${err?.message}`);
      }
    }

    if (!savedToDb) {
      memConv.messages.push(memUserMsg);
      userMsgMapped = this.mapMessageRecord(memUserMsg);

      const isSystemNotice = rawText.startsWith('[System]');
      if (senderType === 'USER' && !isSystemNotice) {
        const replySpec = this.generateOwnerReply(rawText, hasImage, isFlatmate);
        const memReply: ChatMessageRecord = {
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

    this.logger.log(
      `💬 Chat saved [${dto.propertyId}] (${savedToDb ? 'PostgreSQL' : 'Store'}): "${(rawText || '[Photo]').slice(0, 32)}"`,
    );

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

  async unlockChat(dto: UnlockChatDto, userId?: string) {
    const targetUserId = this.normalizeUserId(userId || dto.userId);
    const amount = dto.amount ?? 99;
    const txnId = dto.paymentTxnId || `TXN_UNLOCK_${Date.now()}`;
    const ownerName = dto.ownerName || 'Property Owner';
    const ownerPhone = dto.ownerPhone || '+91 98765 43210';

    // Record unlock in memory/disk store
    const memConv = this.findOrCreateMemoryConversation(
      dto.propertyId,
      targetUserId,
      ownerName,
      ownerPhone,
      dto.propertyTitle,
    );
    memConv.isUnlocked = true;
    memConv.paidTxnId = txnId;

    const existingUnlock = mockDb.chatUnlocks.find(
      (u) => u.propertyId === dto.propertyId && u.userId === targetUserId,
    );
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

    // Add centered system pill message + welcome reply
    const unlockNoticeText = `[System] Chat unlocked · ₹${amount} paid`;
    const sendResult = await this.sendMessage(
      {
        propertyId: dto.propertyId,
        userId: targetUserId,
        ownerName,
        ownerPhone,
        senderName: dto.senderName || 'Customer',
        senderType: 'SYSTEM',
        text: unlockNoticeText,
      },
      targetUserId,
    );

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

  async markPaymentCompleted(dto: MarkChatPaymentDto, userId?: string) {
    const targetUserId = this.normalizeUserId(userId || dto.userId);
    const txnId = dto.paymentTxnId || `TXN_TOKEN_${Date.now()}`;
    const amount = dto.amount || 2000;

    // Update memory conversation prompt message
    const memConv = mockDb.chatConversations.find(
      (c) => c.propertyId === dto.propertyId && c.userId === targetUserId,
    );
    if (memConv) {
      for (const m of memConv.messages) {
        if ((dto.messageId && m.id === dto.messageId) || (m.isPaymentPrompt && m.paymentStatus !== 'COMPLETED')) {
          m.paymentStatus = 'COMPLETED';
          m.paymentTxnId = txnId;
        }
      }
      mockDb.saveToDisk();
    }

    // Update PostgreSQL ChatMessage if connected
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
      } catch (err: any) {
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

  async getConversation(propertyId: string, userId?: string) {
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
      } catch {
        // Fall through to persistent store
      }
    }

    const memConv = mockDb.chatConversations.find(
      (c) => c.propertyId === propertyId && (!targetUserId || c.userId === targetUserId),
    );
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

  async listConversations(userId?: string) {
    const targetUserId = this.normalizeUserId(userId);
    const results: any[] = [];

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
      } catch {
        // Fallback to memory store
      }
    }

    for (const mc of mockDb.chatConversations) {
      if (mc.userId !== targetUserId) continue;
      if (results.some((r) => r.propertyId === mc.propertyId)) continue;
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

  async getChatStatus(propertyId: string, userId?: string) {
    const unlockFee = 99;
    if (!propertyId) {
      return { isUnlocked: false, unlockFee };
    }

    const targetUserId = userId ? this.normalizeUserId(userId) : undefined;

    // 1. Check PostgreSQL PaymentTransaction (supports both FK propertyId and metadata.propertyIdRef)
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
      } catch {
        // Check local unlock store below
      }
    }

    // 2. Check persistent local unlock store
    const localUnlock = mockDb.chatUnlocks.find(
      (u) => u.propertyId === propertyId && (!targetUserId || u.userId === targetUserId),
    );
    if (localUnlock) {
      return {
        isUnlocked: true,
        unlockFee,
        paidTxnId: localUnlock.gatewayTxnId,
        purpose: localUnlock.purpose,
      };
    }

    const localConv = mockDb.chatConversations.find(
      (c) => c.propertyId === propertyId && (!targetUserId || c.userId === targetUserId) && c.isUnlocked,
    );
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

  async handleWebhook(dto: ChatWebhookDto) {
    this.logger.log(`📥 Incoming Chat Webhook received: [${dto.event}]`);
    return {
      success: true,
      receivedEvent: dto.event,
      timestamp: new Date().toISOString(),
    };
  }
}
