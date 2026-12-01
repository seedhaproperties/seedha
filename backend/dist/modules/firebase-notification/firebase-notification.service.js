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
var FirebaseNotificationService_1;
import { Injectable, Logger, NotFoundException, BadRequestException, Optional, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, cert, applicationDefault, getApps, getApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaService } from '../../database/prisma.service.js';
import { EventsGateway } from '../events/events.gateway.js';
import { NotificationQueueService } from '../jobs/notification-queue.service.js';
import { mockDb } from '../../common/mock-db.js';
let FirebaseNotificationService = FirebaseNotificationService_1 = class FirebaseNotificationService {
    configService;
    prisma;
    eventsGateway;
    notificationQueue;
    logger = new Logger(FirebaseNotificationService_1.name);
    firebaseApp = null;
    isConfigured = false;
    formatRelativeTime(dateInput) {
        if (!dateInput)
            return 'Just now';
        const ts = new Date(dateInput).getTime();
        if (!Number.isFinite(ts))
            return 'Just now';
        const diffMs = Math.max(0, Date.now() - ts);
        const mins = Math.floor(diffMs / 60000);
        if (mins < 1)
            return 'Just now';
        if (mins < 60)
            return `${mins}m ago`;
        const hours = Math.floor(mins / 60);
        if (hours < 24)
            return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        if (days === 1)
            return 'Yesterday';
        if (days < 7)
            return `${days} days ago`;
        return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    }
    isTestArtifact(title, location) {
        const combined = `${title || ''} ${location || ''}`;
        return /socket\s*e2e|e2e\s*test|e2e\s*villa|dummy|sample\s*test|krishan|jhon\s*pent\s*house|mdr072/i.test(combined);
    }
    recordNotification(item) {
        const now = new Date();
        const entry = {
            id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            userId: item.userId,
            type: item.type,
            title: item.title,
            body: item.body,
            time: 'Just now',
            unread: item.unread !== undefined ? item.unread : true,
            screen: item.screen,
            params: item.params,
            createdAt: now.toISOString(),
        };
        mockDb.notifications.unshift(entry);
        if (mockDb.notifications.length > 100) {
            mockDb.notifications.pop();
        }
        mockDb.saveToDisk();
        this.eventsGateway?.emitNotification(entry);
        return entry;
    }
    markNotificationRead(userId, notificationId) {
        const key = userId || 'guest';
        const existing = new Set(mockDb.readNotificationIds[key] || []);
        existing.add(notificationId);
        mockDb.readNotificationIds[key] = Array.from(existing);
        const stored = mockDb.notifications.find((n) => n.id === notificationId);
        if (stored)
            stored.unread = false;
        mockDb.saveToDisk();
        return { success: true, notificationId };
    }
    markAllNotificationsRead(userId, notificationIds) {
        const key = userId || 'guest';
        const existing = new Set(mockDb.readNotificationIds[key] || []);
        if (Array.isArray(notificationIds)) {
            notificationIds.forEach((id) => existing.add(id));
        }
        for (const n of mockDb.notifications) {
            if (!userId || !n.userId || n.userId === userId) {
                existing.add(n.id);
                n.unread = false;
            }
        }
        mockDb.readNotificationIds[key] = Array.from(existing);
        mockDb.saveToDisk();
        return { success: true };
    }
    async getUserNotificationFeed(userId) {
        const feed = [];
        const seenIds = new Set();
        const readKey = userId || 'guest';
        const readSet = new Set(mockDb.readNotificationIds[readKey] || []);
        const pushItem = (raw) => {
            if (!raw || !raw.id || seenIds.has(raw.id))
                return;
            seenIds.add(raw.id);
            const createdAt = raw.createdAt ? new Date(raw.createdAt) : new Date();
            feed.push({
                id: raw.id,
                type: raw.type || 'property',
                title: raw.title,
                body: raw.body,
                time: this.formatRelativeTime(createdAt),
                unread: readSet.has(raw.id) ? false : Boolean(raw.unread),
                screen: raw.screen,
                params: raw.params,
                createdAt,
            });
        };
        for (const item of mockDb.notifications) {
            if ((!userId || !item.userId || item.userId === userId) && !this.isTestArtifact(item.title, item.body)) {
                pushItem(item);
            }
        }
        if (this.prisma.isConnected && userId) {
            try {
                const [visits, payments, userProps, chatMsgs, loanReqs, agreements] = await Promise.all([
                    this.prisma.siteVisit.findMany({
                        where: { userId },
                        include: { property: { select: { id: true, title: true } } },
                        orderBy: { updatedAt: 'desc' },
                        take: 10,
                    }),
                    this.prisma.paymentTransaction.findMany({
                        where: { userId, paymentStatus: 'SUCCESS' },
                        orderBy: { createdAt: 'desc' },
                        take: 8,
                    }),
                    this.prisma.property.findMany({
                        where: { ownerId: userId },
                        orderBy: { updatedAt: 'desc' },
                        take: 8,
                    }),
                    this.prisma.chatConversation.findMany({
                        where: { userId },
                        include: {
                            messages: {
                                where: { senderType: 'OWNER' },
                                orderBy: { createdAt: 'desc' },
                                take: 1,
                            },
                            property: { select: { id: true, title: true, location: true, priceLabel: true, ownerName: true, ownerPhone: true, images: true } },
                        },
                        orderBy: { updatedAt: 'desc' },
                        take: 8,
                    }),
                    this.prisma.homeLoanRequest.findMany({
                        where: { userId },
                        orderBy: { updatedAt: 'desc' },
                        take: 5,
                    }),
                    this.prisma.rentalAgreementOrder.findMany({
                        where: { userId },
                        orderBy: { updatedAt: 'desc' },
                        take: 5,
                    }),
                ]);
                for (const v of visits) {
                    pushItem({
                        id: `db-visit-${v.id}`,
                        type: 'visit',
                        title: v.status === 'CONFIRMED' ? 'Site Visit Confirmed' : v.status === 'CANCELLED' ? 'Site Visit Cancelled' : 'Site Visit Requested',
                        body: `Visit for "${v.property?.title || 'Property'}" scheduled on ${v.date} (${v.timeSlot}).`,
                        unread: v.status !== 'CANCELLED',
                        screen: 'bookVisit',
                        params: { propertyId: v.propertyId, visitId: v.id },
                        createdAt: v.updatedAt || v.createdAt,
                    });
                }
                for (const p of payments) {
                    pushItem({
                        id: `db-pay-${p.id}`,
                        type: 'loan',
                        title: 'Payment Verified',
                        body: `₹${Number(p.amount).toLocaleString('en-IN')} confirmed for ${p.purpose}.`,
                        unread: false,
                        screen: 'payments',
                        params: { txnId: p.gatewayTxnId },
                        createdAt: p.createdAt,
                    });
                }
                for (const prop of userProps) {
                    if (this.isTestArtifact(prop.title, prop.location))
                        continue;
                    pushItem({
                        id: `db-prop-${prop.id}-${prop.status}`,
                        type: prop.verified || prop.status === 'PUBLISHED' ? 'verified' : 'property',
                        title: prop.status === 'PUBLISHED' ? 'Listing Published & Verified' : `Property Status: ${prop.status}`,
                        body: `"${prop.title}" in ${prop.location} (${prop.priceLabel}).`,
                        unread: prop.status === 'PUBLISHED',
                        screen: 'propertyDetail',
                        params: { property: prop, id: prop.id },
                        createdAt: prop.updatedAt || prop.createdAt,
                    });
                }
                for (const conv of chatMsgs) {
                    const latestReply = conv.messages?.[0];
                    if (!latestReply)
                        continue;
                    pushItem({
                        id: `db-chat-${latestReply.id}`,
                        type: 'message',
                        title: `Reply from ${conv.ownerName || 'Owner'}`,
                        body: latestReply.text.replace(/\[\[PHOTO:.*?\]\]/g, '📷 Shared a photo').slice(0, 90),
                        unread: true,
                        screen: 'chat',
                        params: { property: conv.property || { id: conv.propertyId, ownerName: conv.ownerName, ownerPhone: conv.ownerPhone } },
                        createdAt: latestReply.createdAt,
                    });
                }
                for (const loan of loanReqs) {
                    pushItem({
                        id: `db-loan-${loan.id}-${loan.status}`,
                        type: 'loan',
                        title: `Home Loan Update (${loan.selectedBank || 'Seedha Finance'})`,
                        body: `Your ₹${Number(loan.loanAmount).toLocaleString('en-IN')} loan request status is ${loan.status.replace(/_/g, ' ')}.`,
                        unread: true,
                        screen: 'homeLoan',
                        createdAt: loan.updatedAt || loan.createdAt,
                    });
                }
                for (const ag of agreements) {
                    pushItem({
                        id: `db-agreement-${ag.id}-${ag.status}`,
                        type: 'verified',
                        title: 'Rental Agreement Update',
                        body: `Agreement #${ag.id.slice(0, 8)} status: ${ag.status.replace(/_/g, ' ')}.`,
                        unread: true,
                        screen: 'rentalAgreement',
                        createdAt: ag.updatedAt || ag.createdAt,
                    });
                }
            }
            catch (err) {
                this.logger.warn(`PostgreSQL notification feed notice: ${err?.message}`);
            }
        }
        for (const v of mockDb.siteVisits) {
            if (!userId || !v.userId || v.userId === userId) {
                const prop = mockDb.properties.find((p) => p.id === v.propertyId);
                pushItem({
                    id: `visit-${v.id}`,
                    type: 'visit',
                    title: `Visit ${v.status === 'CONFIRMED' ? 'Confirmed' : 'Scheduled'}`,
                    body: `Visit to ${prop ? prop.title : 'property'} scheduled for ${v.date} (${v.timeSlot}).`,
                    unread: v.status !== 'CANCELLED',
                    screen: 'bookVisit',
                    params: { propertyId: v.propertyId, visitId: v.id },
                    createdAt: v.updatedAt || v.createdAt,
                });
            }
        }
        for (const conv of mockDb.chatConversations) {
            if (userId && conv.userId !== userId)
                continue;
            const ownerMessages = conv.messages.filter((m) => m.senderType === 'OWNER');
            const latest = ownerMessages[ownerMessages.length - 1];
            if (latest) {
                pushItem({
                    id: `chat-${latest.id}`,
                    type: 'message',
                    title: `Reply from ${conv.ownerName}`,
                    body: (latest.text || '📷 Shared a photo').slice(0, 90),
                    unread: true,
                    screen: 'chat',
                    params: {
                        property: {
                            id: conv.propertyId,
                            title: conv.propertyTitle || 'Property Listing',
                            ownerName: conv.ownerName,
                            ownerPhone: conv.ownerPhone,
                        },
                    },
                    createdAt: latest.createdAt,
                });
            }
        }
        for (const unlock of mockDb.chatUnlocks) {
            if (userId && unlock.userId !== userId)
                continue;
            pushItem({
                id: `unlock-${unlock.id}`,
                type: 'loan',
                title: 'Direct Owner Chat Unlocked',
                body: `₹${unlock.amount} verified (${unlock.gatewayTxnId}). Real-time chat is active.`,
                unread: false,
                screen: 'payments',
                createdAt: unlock.createdAt,
            });
        }
        feed.sort((a, b) => {
            const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return tB - tA;
        });
        return feed;
    }
    constructor(configService, prisma, eventsGateway, notificationQueue) {
        this.configService = configService;
        this.prisma = prisma;
        this.eventsGateway = eventsGateway;
        this.notificationQueue = notificationQueue;
    }
    async onModuleInit() {
        this.initFirebaseAdmin();
        this.notificationQueue?.registerHandler('push-send-to-user', async (data) => {
            if (data?.userId && data?.payload) {
                await this.sendToUser(data.userId, data.payload);
            }
        });
    }
    initFirebaseAdmin() {
        const existingApps = getApps();
        if (existingApps.length > 0) {
            this.firebaseApp = getApp();
            this.isConfigured = true;
            this.logger.log('🔥 Reusing existing Firebase Admin App instance');
            return;
        }
        const projectId = this.configService.get('FIREBASE_PROJECT_ID') || process.env.FIREBASE_PROJECT_ID;
        const clientEmail = this.configService.get('FIREBASE_CLIENT_EMAIL') || process.env.FIREBASE_CLIENT_EMAIL;
        const rawPrivateKey = this.configService.get('FIREBASE_PRIVATE_KEY') || process.env.FIREBASE_PRIVATE_KEY;
        const credentialsPath = this.configService.get('FIREBASE_CREDENTIALS_PATH') ||
            process.env.FIREBASE_CREDENTIALS_PATH;
        const serviceAccountJson = this.configService.get('FIREBASE_SERVICE_ACCOUNT_JSON') ||
            process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
        try {
            if (projectId && clientEmail && rawPrivateKey) {
                const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
                this.firebaseApp = initializeApp({
                    credential: cert({
                        projectId,
                        clientEmail,
                        privateKey,
                    }),
                });
                this.isConfigured = true;
                this.logger.log(`🔥 Firebase Admin SDK initialized successfully for project: ${projectId}`);
                return;
            }
            if (serviceAccountJson) {
                const parsed = JSON.parse(serviceAccountJson);
                this.firebaseApp = initializeApp({
                    credential: cert(parsed),
                });
                this.isConfigured = true;
                this.logger.log(`🔥 Firebase Admin SDK initialized from JSON for project: ${parsed.project_id || 'configured'}`);
                return;
            }
            let resolvedPath = credentialsPath ? path.resolve(credentialsPath) : '';
            if (credentialsPath && !fs.existsSync(resolvedPath)) {
                const backendRelative = path.resolve(process.cwd(), 'backend', credentialsPath);
                if (fs.existsSync(backendRelative)) {
                    resolvedPath = backendRelative;
                }
            }
            if (resolvedPath && fs.existsSync(resolvedPath)) {
                const fileContent = fs.readFileSync(resolvedPath, 'utf8');
                const parsed = JSON.parse(fileContent);
                this.firebaseApp = initializeApp({
                    credential: cert(parsed),
                });
                this.isConfigured = true;
                this.logger.log(`🔥 Firebase Admin SDK initialized from file: ${resolvedPath} (${parsed.project_id})`);
                return;
            }
            if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
                this.firebaseApp = initializeApp({
                    credential: applicationDefault(),
                });
                this.isConfigured = true;
                this.logger.log('🔥 Firebase Admin SDK initialized with Google Application Default Credentials');
                return;
            }
            this.isConfigured = false;
            this.logger.log('ℹ️ Firebase credentials not provided (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY). Operating in simulation mode (push notifications will be logged to console).');
        }
        catch (err) {
            this.isConfigured = false;
            this.logger.error(`❌ Failed to initialize Firebase Admin SDK: ${err.message}`, err.stack);
        }
    }
    async checkHealth() {
        const timestamp = new Date().toISOString();
        if (!this.isConfigured || !this.firebaseApp) {
            return {
                status: 'simulated',
                configured: false,
                timestamp,
            };
        }
        try {
            const tokenResult = await this.firebaseApp.options.credential?.getAccessToken();
            const projectId = this.firebaseApp.options.projectId;
            const clientEmail = this.configService.get('FIREBASE_CLIENT_EMAIL') ||
                process.env.FIREBASE_CLIENT_EMAIL ||
                'configured';
            return {
                status: 'connected',
                configured: true,
                projectId,
                clientEmail,
                tokenValid: !!tokenResult?.access_token,
                expiresIn: tokenResult?.expires_in,
                timestamp,
            };
        }
        catch (err) {
            this.logger.error(`❌ Firebase connection health check failed: ${err.message}`);
            return {
                status: 'error',
                configured: this.isConfigured,
                timestamp,
                error: err.message,
            };
        }
    }
    async sendTestNotification(token, title, body, data) {
        const cleanToken = token.trim();
        if (!cleanToken) {
            throw new BadRequestException('Target FCM device token cannot be empty');
        }
        const timestamp = new Date().toISOString();
        const notificationTitle = title || 'Seedha Properties Test Alert 🔔';
        const notificationBody = body || 'This is a test notification verifying live Firebase Admin SDK delivery.';
        if (!this.isConfigured || !this.firebaseApp) {
            this.logger.log(`[FCM SIMULATION TEST] To token: ${cleanToken.slice(0, 10)}... Title: "${notificationTitle}" Body: "${notificationBody}"`);
            return {
                success: true,
                messageId: `simulated_msg_${Date.now()}`,
                message: 'Notification simulated (Firebase credentials not in live mode)',
                timestamp,
            };
        }
        const sanitizedData = {};
        if (data) {
            for (const [key, val] of Object.entries(data)) {
                sanitizedData[key] = String(val);
            }
        }
        const message = {
            token: cleanToken,
            notification: {
                title: notificationTitle,
                body: notificationBody,
            },
            data: sanitizedData,
            android: {
                priority: 'high',
                notification: {
                    sound: 'default',
                    channelId: 'seedha_notifications',
                    priority: 'high',
                    defaultVibrateTimings: true,
                },
            },
            apns: {
                payload: {
                    aps: {
                        sound: 'default',
                        badge: 1,
                    },
                },
            },
        };
        try {
            const messaging = getMessaging(this.firebaseApp);
            const messageId = await messaging.send(message);
            this.logger.log(`✅ Test FCM notification sent successfully! Message ID: ${messageId}`);
            return {
                success: true,
                messageId,
                timestamp,
            };
        }
        catch (err) {
            const errorCode = err.code || 'messaging/unknown-error';
            this.logger.warn(`⚠️ Test FCM notification error: [${errorCode}] ${err.message}`);
            return {
                success: false,
                errorCode,
                message: err.message,
                timestamp,
            };
        }
    }
    async registerDeviceToken(userId, token, platform = 'android') {
        const cleanToken = token.trim();
        if (!cleanToken) {
            throw new BadRequestException('FCM device token cannot be empty');
        }
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            throw new NotFoundException(`User with id '${userId}' not found`);
        }
        const record = await this.prisma.deviceToken.upsert({
            where: { token: cleanToken },
            update: {
                userId,
                platform: platform.toLowerCase(),
                updatedAt: new Date(),
            },
            create: {
                userId,
                token: cleanToken,
                platform: platform.toLowerCase(),
            },
        });
        this.logger.log(`📲 Registered device token for user: ${user.email} (${userId}) [Platform: ${platform}]`);
        return {
            success: true,
            message: 'FCM device token registered successfully',
            deviceTokenId: record.id,
        };
    }
    async unregisterDeviceToken(userId, token) {
        const cleanToken = token.trim();
        try {
            await this.prisma.deviceToken.deleteMany({
                where: {
                    token: cleanToken,
                    userId,
                },
            });
            this.logger.log(`📲 Unregistered device token for user: ${userId}`);
            return {
                success: true,
                message: 'FCM device token unregistered successfully',
            };
        }
        catch (err) {
            this.logger.warn(`Failed unregistering token for user ${userId}: ${err.message}`);
            return {
                success: false,
                message: 'Device token was not found or already removed',
            };
        }
    }
    async sendToUser(userId, payload) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { deviceTokens: true },
        });
        if (!user) {
            throw new NotFoundException(`User with id '${userId}' not found`);
        }
        const tokens = user.deviceTokens.map((d) => d.token);
        if (tokens.length === 0) {
            this.logger.warn(`[SendToUser] No registered device tokens found for user ${user.email} (${userId})`);
            return {
                success: false,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: 'No registered devices found for target user',
            };
        }
        return this.sendMulticastToTokens(tokens, payload, `User: ${user.email} (${userId})`);
    }
    async sendToUsers(userIds, payload) {
        if (!userIds || userIds.length === 0) {
            throw new BadRequestException('At least one user ID must be provided');
        }
        const deviceRecords = await this.prisma.deviceToken.findMany({
            where: { userId: { in: userIds } },
        });
        const tokens = deviceRecords.map((d) => d.token);
        if (tokens.length === 0) {
            return {
                success: false,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: 'No active device tokens found for the specified users',
            };
        }
        return this.sendMulticastToTokens(tokens, payload, `${userIds.length} users`);
    }
    async sendMulticastToTokens(tokens, payload, targetDescription) {
        const totalDevices = tokens.length;
        if (!this.isConfigured || !this.firebaseApp) {
            this.logger.log(`[FCM SIMULATION] Push notification to ${targetDescription} (${totalDevices} devices):
  Title: "${payload.title}"
  Body: "${payload.body}"
  Data: ${JSON.stringify(payload.data || {})}`);
            return {
                success: true,
                totalDevices,
                sentCount: totalDevices,
                failureCount: 0,
                cleanedTokens: 0,
                message: 'Notification processed in simulation mode (credentials not configured)',
            };
        }
        const sanitizedData = {};
        if (payload.data) {
            for (const [key, val] of Object.entries(payload.data)) {
                sanitizedData[key] = String(val);
            }
        }
        const message = {
            tokens,
            notification: {
                title: payload.title,
                body: payload.body,
            },
            data: sanitizedData,
            android: {
                priority: 'high',
                notification: {
                    sound: 'default',
                    channelId: 'seedha_notifications',
                    priority: 'high',
                    defaultVibrateTimings: true,
                },
            },
            apns: {
                payload: {
                    aps: {
                        sound: 'default',
                        badge: 1,
                    },
                },
            },
        };
        try {
            const messaging = getMessaging(this.firebaseApp);
            const response = await messaging.sendEachForMulticast(message);
            const sentCount = response.successCount;
            const failureCount = response.failureCount;
            const deadTokens = [];
            response.responses.forEach((resp, idx) => {
                if (!resp.success && resp.error) {
                    const code = resp.error.code;
                    if (code === 'messaging/invalid-registration-token' ||
                        code === 'messaging/registration-token-not-registered') {
                        deadTokens.push(tokens[idx]);
                    }
                    else {
                        this.logger.warn(`FCM delivery error for device ${tokens[idx].slice(-8)}: ${resp.error.message}`);
                    }
                }
            });
            let cleanedTokens = 0;
            if (deadTokens.length > 0) {
                const deleteResult = await this.prisma.deviceToken.deleteMany({
                    where: { token: { in: deadTokens } },
                });
                cleanedTokens = deleteResult.count;
                this.logger.log(`🧹 Cleaned up ${cleanedTokens} expired/invalid FCM device tokens`);
            }
            this.logger.log(`📢 Push Notification Sent to ${targetDescription} - Success: ${sentCount}, Failed: ${failureCount}, Cleaned: ${cleanedTokens}`);
            return {
                success: sentCount > 0 || failureCount === 0,
                totalDevices,
                sentCount,
                failureCount,
                cleanedTokens,
            };
        }
        catch (err) {
            this.logger.error(`❌ FCM multicast delivery failed: ${err.message}`, err.stack);
            return {
                success: false,
                totalDevices,
                sentCount: 0,
                failureCount: totalDevices,
                cleanedTokens: 0,
                message: err.message,
            };
        }
    }
    async getDeviceTokensForUser(userId) {
        return this.prisma.deviceToken.findMany({
            where: { userId },
            orderBy: { updatedAt: 'desc' },
        });
    }
    async sendAnnouncement(title, body, data) {
        this.recordNotification({
            type: 'property',
            title,
            body,
            screen: data?.screen || 'notifications',
            params: data,
        });
        const allTokens = await this.prisma.deviceToken.findMany({
            select: { token: true },
        });
        const tokens = Array.from(new Set(allTokens.map((t) => t.token)));
        if (tokens.length === 0) {
            this.logger.log(`[Announcement] No devices registered for announcement "${title}"`);
            return {
                success: true,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: 'No registered devices to broadcast announcement to.',
            };
        }
        return this.sendMulticastToTokens(tokens, {
            title,
            body,
            data: {
                ...data,
                screen: data?.screen || 'notifications',
                type: 'ANNOUNCEMENT',
            },
        }, 'All registered devices (Announcement)');
    }
    async sendPropertyEnquiryNotification(ownerId, propertyTitle, customerName, message, propertyId) {
        this.recordNotification({
            userId: ownerId,
            type: 'message',
            title: 'New Property Enquiry 🏠',
            body: `${customerName} enquired on "${propertyTitle}": "${message.slice(0, 80)}"`,
            screen: 'chat',
            params: { propertyId },
        });
        return this.sendToUser(ownerId, {
            title: 'New Property Enquiry 🏠',
            body: `${customerName} enquired on "${propertyTitle}": "${message.slice(0, 80)}"`,
            data: {
                screen: 'chat',
                propertyId,
                type: 'ENQUIRY',
            },
        }).catch((err) => {
            this.logger.warn(`Property enquiry push notification notice: ${err.message}`);
            return {
                success: false,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: err.message,
            };
        });
    }
    async sendPropertyStatusNotification(ownerId, propertyTitle, status, reason, propertyId) {
        const isApproved = status === 'APPROVED';
        const title = isApproved
            ? 'Property Listing Approved! 🎉'
            : 'Property Listing Update ⚠️';
        const body = isApproved
            ? `Your property "${propertyTitle}" has been verified and is now live on Seedha Properties!`
            : `Your listing "${propertyTitle}" requires changes: ${reason || 'Needs review'}`;
        this.recordNotification({
            userId: ownerId,
            type: isApproved ? 'verified' : 'property',
            title,
            body,
            screen: 'propertyDetail',
            params: { propertyId },
        });
        const pushPayload = {
            title,
            body,
            data: {
                screen: 'propertyDetail',
                propertyId: propertyId || '',
                status,
                type: isApproved ? 'PROPERTY_APPROVED' : 'PROPERTY_REJECTED',
            },
        };
        if (this.notificationQueue) {
            await this.notificationQueue.enqueue('push-send-to-user', { userId: ownerId, payload: pushPayload }, () => this.sendToUser(ownerId, pushPayload));
            return {
                success: true,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: 'Notification queued for background delivery',
            };
        }
        return this.sendToUser(ownerId, pushPayload).catch((err) => {
            this.logger.warn(`Property status push notification notice: ${err.message}`);
            return {
                success: false,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: err.message,
            };
        });
    }
    async sendBookingConfirmationNotification(userId, propertyTitle, date, timeSlot, propertyId, visitId) {
        this.recordNotification({
            userId,
            type: 'visit',
            title: 'Site Visit Confirmed! 🏡',
            body: `Your visit for "${propertyTitle}" on ${date} (${timeSlot}) has been confirmed!`,
            screen: 'bookVisit',
            params: { propertyId, visitId },
        });
        return this.sendToUser(userId, {
            title: 'Site Visit Confirmed! 🏡',
            body: `Your visit for "${propertyTitle}" on ${date} (${timeSlot}) has been confirmed!`,
            data: {
                screen: 'bookVisit',
                propertyId,
                visitId,
                type: 'VISIT_CONFIRMED',
            },
        }).catch((err) => {
            this.logger.warn(`Booking confirmation push notice: ${err.message}`);
            return {
                success: false,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: err.message,
            };
        });
    }
    async sendPaymentNotification(userId, amount, purpose, status, txnId, reason) {
        const isSuccess = status === 'SUCCESS';
        const title = isSuccess
            ? 'Payment Successful! ✅'
            : 'Payment Failed ❌';
        const body = isSuccess
            ? `Payment of ₹${amount.toLocaleString('en-IN')} for ${purpose} was successful. Txn: ${txnId}`
            : `Payment of ₹${amount.toLocaleString('en-IN')} could not be processed: ${reason || 'Transaction failed'}`;
        this.recordNotification({
            userId,
            type: 'loan',
            title,
            body,
            screen: 'payments',
            params: { txnId },
        });
        return this.sendToUser(userId, {
            title,
            body,
            data: {
                screen: 'payments',
                txnId,
                status,
                type: isSuccess ? 'PAYMENT_SUCCESS' : 'PAYMENT_FAILED',
            },
        }).catch((err) => {
            this.logger.warn(`Payment push notification notice: ${err.message}`);
            return {
                success: false,
                totalDevices: 0,
                sentCount: 0,
                failureCount: 0,
                cleanedTokens: 0,
                message: err.message,
            };
        });
    }
};
FirebaseNotificationService = FirebaseNotificationService_1 = __decorate([
    Injectable(),
    __param(2, Optional()),
    __param(3, Optional()),
    __metadata("design:paramtypes", [ConfigService,
        PrismaService,
        EventsGateway,
        NotificationQueueService])
], FirebaseNotificationService);
export { FirebaseNotificationService };
//# sourceMappingURL=firebase-notification.service.js.map