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
var EventsGateway_1;
import { WebSocketGateway, WebSocketServer, SubscribeMessage, ConnectedSocket, MessageBody, } from '@nestjs/websockets';
import { Logger, Optional } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { resolveCorsOrigin } from '../../config/env.validation.js';
import { RedisService } from '../redis/redis.service.js';
const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'OPS_MANAGER']);
let EventsGateway = EventsGateway_1 = class EventsGateway {
    jwtService;
    redisService;
    server;
    logger = new Logger(EventsGateway_1.name);
    memoryPresenceSockets = new Map();
    constructor(jwtService, redisService) {
        this.jwtService = jwtService;
        this.redisService = redisService;
    }
    afterInit(_server) {
        this.logger.log('⚡ Socket.IO Real-time EventsGateway initialized');
    }
    isProduction() {
        return (process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
    }
    isDevBypassToken(token) {
        if (!token || this.isProduction())
            return false;
        return (token === 'dev-bypass-token' ||
            token === 'dev-user-token' ||
            token === 'admin_token' ||
            token.startsWith('mock_') ||
            token.startsWith('demo_'));
    }
    authenticateToken(token, fallbackUserId, fallbackRole) {
        if (token) {
            if (this.isDevBypassToken(token)) {
                const requestedRole = (fallbackRole || (token === 'admin_token' ? 'ADMIN' : 'USER')).toUpperCase();
                return {
                    id: fallbackUserId || (requestedRole === 'ADMIN' ? 'usr_admin' : 'usr_dev'),
                    email: requestedRole === 'ADMIN' ? 'admin@seedhaproperties.com' : undefined,
                    role: requestedRole,
                    verifiedJwt: false,
                };
            }
            try {
                const payload = this.jwtService.verify(token);
                if (payload && (payload.sub || payload.id)) {
                    return {
                        id: payload.sub || payload.id,
                        email: payload.email,
                        role: String(payload.role || 'USER').toUpperCase(),
                        verifiedJwt: true,
                    };
                }
            }
            catch {
                return null;
            }
        }
        if (!this.isProduction() && fallbackUserId) {
            return {
                id: fallbackUserId,
                role: String(fallbackRole || 'USER').toUpperCase(),
                verifiedJwt: false,
            };
        }
        return null;
    }
    async markUserOnline(userId, socketId) {
        if (!userId)
            return;
        let sockets = this.memoryPresenceSockets.get(userId);
        const wasOffline = !sockets || sockets.size === 0;
        if (!sockets) {
            sockets = new Set();
            this.memoryPresenceSockets.set(userId, sockets);
        }
        sockets.add(socketId);
        if (this.redisService) {
            await this.redisService.sadd(`presence:sockets:${userId}`, socketId, 3600);
        }
        if (wasOffline && this.server) {
            this.server.emit('presence:update', {
                userId,
                online: true,
                lastSeen: new Date().toISOString(),
            });
        }
    }
    async markUserOffline(userId, socketId) {
        if (!userId)
            return;
        const sockets = this.memoryPresenceSockets.get(userId);
        if (sockets) {
            sockets.delete(socketId);
            if (sockets.size === 0) {
                this.memoryPresenceSockets.delete(userId);
            }
        }
        if (this.redisService) {
            await this.redisService.srem(`presence:sockets:${userId}`, socketId);
            await this.redisService.set(`presence:last_seen:${userId}`, new Date().toISOString(), 86400);
        }
        const stillOnline = (this.memoryPresenceSockets.get(userId)?.size || 0) > 0;
        if (!stillOnline && this.server) {
            this.server.emit('presence:update', {
                userId,
                online: false,
                lastSeen: new Date().toISOString(),
            });
        }
    }
    async isUserOnline(userId) {
        if ((this.memoryPresenceSockets.get(userId)?.size || 0) > 0) {
            return true;
        }
        if (this.redisService) {
            const members = await this.redisService.smembers(`presence:sockets:${userId}`);
            return members.length > 0;
        }
        return false;
    }
    async handleConnection(client) {
        try {
            const rawToken = client.handshake.auth?.token ||
                client.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '') ||
                (typeof client.handshake.query?.token === 'string'
                    ? client.handshake.query.token
                    : undefined);
            const fallbackRole = client.handshake.auth?.isAdmin
                ? 'ADMIN'
                : client.handshake.auth?.role;
            const user = this.authenticateToken(rawToken, client.handshake.auth?.userId, fallbackRole);
            client.data.user = user;
            if (user) {
                const userRoom = `user_${user.id}`;
                client.join(userRoom);
                await this.markUserOnline(user.id, client.id);
                this.logger.log(`🔌 Client ${client.id} joined [${userRoom}] (role: ${user.role}, jwt: ${user.verifiedJwt})`);
                const canJoinAdmin = ADMIN_ROLES.has(user.role) &&
                    (!this.isProduction() || user.verifiedJwt);
                if (canJoinAdmin) {
                    client.join('admin_room');
                    this.logger.log(`🛡️ Client ${client.id} joined [admin_room]`);
                }
            }
            else {
                client.join('public_room');
                this.logger.log(`🔌 Guest client ${client.id} joined [public_room]`);
            }
            client.emit('connection:established', {
                eventId: `evt_${Date.now()}`,
                socketId: client.id,
                authenticated: !!user,
                userId: user?.id,
                role: user?.role || 'GUEST',
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            this.logger.error(`Error in handleConnection for ${client.id}: ${err?.message}`);
        }
    }
    async handleDisconnect(client) {
        const userId = client.data?.user?.id;
        if (userId) {
            await this.markUserOffline(userId, client.id);
        }
        this.logger.log(`🔌 Client disconnected: ${client.id}`);
    }
    handlePing(_client, _data) {
        return { event: 'pong', timestamp: new Date().toISOString() };
    }
    async handleUserIdentify(client, payload) {
        if (!payload?.userId) {
            return { success: false, message: 'userId required' };
        }
        const authUser = this.authenticateToken(payload.token, payload.userId, payload.isAdmin ? 'ADMIN' : 'USER');
        if (!authUser) {
            return { success: false, message: 'Unauthorized socket identification' };
        }
        const previousUserId = client.data?.user?.id;
        if (previousUserId && previousUserId !== authUser.id) {
            await this.markUserOffline(previousUserId, client.id);
        }
        const room = `user_${authUser.id}`;
        client.join(room);
        client.data.user = authUser;
        await this.markUserOnline(authUser.id, client.id);
        const canJoinAdmin = (ADMIN_ROLES.has(authUser.role) || (Boolean(payload.isAdmin) && !this.isProduction())) &&
            (!this.isProduction() || authUser.verifiedJwt);
        if (canJoinAdmin) {
            client.join('admin_room');
        }
        this.logger.log(`Client ${client.id} identified as user ${authUser.id} (${authUser.role})`);
        return { success: true, room, isAdmin: canJoinAdmin };
    }
    async handlePresenceCheck(payload) {
        const ids = Array.isArray(payload?.userIds) ? payload.userIds.slice(0, 50) : [];
        const status = {};
        for (const id of ids) {
            if (id) {
                status[id] = await this.isUserOnline(id);
            }
        }
        return { success: true, status };
    }
    handleChatJoin(client, payload) {
        if (!payload?.propertyId) {
            return { success: false, message: 'propertyId required' };
        }
        const propertyRoom = `chat_${payload.propertyId}`;
        client.join(propertyRoom);
        const effectiveUserId = client.data?.user?.id || payload.userId;
        const userRoom = effectiveUserId
            ? `chat_${payload.propertyId}_${effectiveUserId}`
            : undefined;
        if (userRoom) {
            client.join(userRoom);
        }
        return { success: true, room: userRoom || propertyRoom };
    }
    handleChatLeave(client, payload) {
        if (payload?.propertyId) {
            client.leave(`chat_${payload.propertyId}`);
            if (payload.userId) {
                client.leave(`chat_${payload.propertyId}_${payload.userId}`);
            }
        }
        return { success: true };
    }
    handleChatTyping(client, payload) {
        if (!payload?.propertyId) {
            return { success: false };
        }
        const typingEvent = {
            propertyId: payload.propertyId,
            userId: client.data?.user?.id || payload.userId,
            isTyping: Boolean(payload.isTyping),
            senderName: payload.senderName || 'User',
            timestamp: new Date().toISOString(),
        };
        client.to(`chat_${payload.propertyId}`).emit('chat:typing', typingEvent);
        return { success: true };
    }
    emitChatMessage(payload) {
        if (!this.server || !payload.propertyId)
            return;
        const eventPayload = {
            eventId: `evt_chat_${payload.propertyId}_${Date.now()}`,
            timestamp: new Date().toISOString(),
            ...payload,
        };
        if (payload.userId) {
            this.server
                .to(`chat_${payload.propertyId}_${payload.userId}`)
                .emit('chat:new-message', eventPayload);
        }
        this.server.to(`chat_${payload.propertyId}`).emit('chat:new-message', eventPayload);
        return eventPayload;
    }
    emitNotification(payload) {
        if (!this.server)
            return;
        const eventPayload = {
            eventId: `evt_notif_${payload.id}_${Date.now()}`,
            timestamp: new Date().toISOString(),
            ...payload,
        };
        if (payload.userId) {
            this.server.to(`user_${payload.userId}`).emit('notification:new', eventPayload);
        }
        else {
            this.server.emit('notification:new', eventPayload);
        }
        return eventPayload;
    }
    emitPropertyCreated(property) {
        const eventPayload = {
            eventId: `evt_create_${property.id}_${Date.now()}`,
            timestamp: new Date().toISOString(),
            property,
        };
        this.logger.log(`📢 Emitting [property:created] to [admin_room] for property: "${property.title}" (${property.id})`);
        this.server.to('admin_room').emit('property:created', eventPayload);
        this.server.emit('property:created:broadcast', eventPayload);
        return eventPayload;
    }
    emitPropertyStatusUpdated(payload) {
        const eventPayload = {
            eventId: `evt_status_${payload.propertyId}_${Date.now()}`,
            timestamp: new Date().toISOString(),
            ...payload,
        };
        this.logger.log(`📢 Emitting [property:status-updated] for ${payload.propertyId} -> Status: ${payload.status}`);
        if (payload.ownerId) {
            const userRoom = `user_${payload.ownerId}`;
            this.server.to(userRoom).emit('property:status-updated', eventPayload);
            this.logger.log(`Delivered to user room [${userRoom}]`);
        }
        this.server.to('admin_room').emit('property:status-updated', eventPayload);
        this.server.emit('property:status-updated', eventPayload);
        return eventPayload;
    }
};
__decorate([
    WebSocketServer(),
    __metadata("design:type", Server)
], EventsGateway.prototype, "server", void 0);
__decorate([
    SubscribeMessage('ping'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Socket, Object]),
    __metadata("design:returntype", void 0)
], EventsGateway.prototype, "handlePing", null);
__decorate([
    SubscribeMessage('user:identify'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Socket, Object]),
    __metadata("design:returntype", Promise)
], EventsGateway.prototype, "handleUserIdentify", null);
__decorate([
    SubscribeMessage('presence:check'),
    __param(0, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EventsGateway.prototype, "handlePresenceCheck", null);
__decorate([
    SubscribeMessage('chat:join'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Socket, Object]),
    __metadata("design:returntype", void 0)
], EventsGateway.prototype, "handleChatJoin", null);
__decorate([
    SubscribeMessage('chat:leave'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Socket, Object]),
    __metadata("design:returntype", void 0)
], EventsGateway.prototype, "handleChatLeave", null);
__decorate([
    SubscribeMessage('chat:typing'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Socket, Object]),
    __metadata("design:returntype", void 0)
], EventsGateway.prototype, "handleChatTyping", null);
EventsGateway = EventsGateway_1 = __decorate([
    WebSocketGateway({
        cors: {
            origin: (origin, callback) => {
                callback(null, resolveCorsOrigin(origin, process.env.SOCKET_IO_CORS_ORIGIN || process.env.CORS_ORIGIN));
            },
            credentials: true,
        },
        transports: ['polling', 'websocket'],
    }),
    __param(1, Optional()),
    __metadata("design:paramtypes", [JwtService,
        RedisService])
], EventsGateway);
export { EventsGateway };
//# sourceMappingURL=events.gateway.js.map