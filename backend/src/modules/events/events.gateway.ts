import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger, Optional } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { resolveCorsOrigin } from '../../config/env.validation.js';
import { RedisService } from '../redis/redis.service.js';

export interface PropertyCreatedEvent {
  eventId: string;
  timestamp: string;
  property: any;
}

export interface PropertyStatusUpdatedEvent {
  eventId: string;
  timestamp: string;
  propertyId: string;
  ownerId?: string;
  status: string;
  verified: boolean;
  rejectionReason?: string;
  listingType?: string;
  propertyType?: string;
  title: string;
  message: string;
}

const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'OPS_MANAGER']);

@WebSocketGateway({
  cors: {
    origin: (origin: string | undefined, callback: (err: Error | null, origin?: any) => void) => {
      callback(
        null,
        resolveCorsOrigin(origin, process.env.SOCKET_IO_CORS_ORIGIN || process.env.CORS_ORIGIN),
      );
    },
    credentials: true,
  },
  transports: ['polling', 'websocket'],
})
export class EventsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(EventsGateway.name);
  private readonly memoryPresenceSockets = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    @Optional() private readonly redisService?: RedisService,
  ) {}

  afterInit(_server: Server) {
    this.logger.log('⚡ Socket.IO Real-time EventsGateway initialized');
  }

  private isProduction(): boolean {
    return (process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
  }

  private isDevBypassToken(token?: string): boolean {
    if (!token || this.isProduction()) return false;
    return (
      token === 'dev-bypass-token' ||
      token === 'dev-user-token' ||
      token === 'admin_token' ||
      token.startsWith('mock_') ||
      token.startsWith('demo_')
    );
  }

  private authenticateToken(
    token?: string,
    fallbackUserId?: string,
    fallbackRole?: string,
  ): { id: string; email?: string; role: string; verifiedJwt: boolean } | null {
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
        const payload: any = this.jwtService.verify(token);
        if (payload && (payload.sub || payload.id)) {
          return {
            id: payload.sub || payload.id,
            email: payload.email,
            role: String(payload.role || 'USER').toUpperCase(),
            verifiedJwt: true,
          };
        }
      } catch {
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

  private async markUserOnline(userId: string, socketId: string) {
    if (!userId) return;
    let sockets = this.memoryPresenceSockets.get(userId);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set<string>();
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

  private async markUserOffline(userId: string, socketId: string) {
    if (!userId) return;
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

  async isUserOnline(userId: string): Promise<boolean> {
    if ((this.memoryPresenceSockets.get(userId)?.size || 0) > 0) {
      return true;
    }
    if (this.redisService) {
      const members = await this.redisService.smembers(`presence:sockets:${userId}`);
      return members.length > 0;
    }
    return false;
  }

  async handleConnection(client: Socket) {
    try {
      const rawToken =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '') ||
        (typeof client.handshake.query?.token === 'string'
          ? client.handshake.query.token
          : undefined);

      const fallbackRole = client.handshake.auth?.isAdmin
        ? 'ADMIN'
        : client.handshake.auth?.role;

      const user = this.authenticateToken(
        rawToken,
        client.handshake.auth?.userId,
        fallbackRole,
      );

      client.data.user = user;

      if (user) {
        const userRoom = `user_${user.id}`;
        client.join(userRoom);
        await this.markUserOnline(user.id, client.id);

        this.logger.log(
          `🔌 Client ${client.id} joined [${userRoom}] (role: ${user.role}, jwt: ${user.verifiedJwt})`,
        );

        const canJoinAdmin =
          ADMIN_ROLES.has(user.role) &&
          (!this.isProduction() || user.verifiedJwt);
        if (canJoinAdmin) {
          client.join('admin_room');
          this.logger.log(`🛡️ Client ${client.id} joined [admin_room]`);
        }
      } else {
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
    } catch (err: any) {
      this.logger.error(`Error in handleConnection for ${client.id}: ${err?.message}`);
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data?.user?.id;
    if (userId) {
      await this.markUserOffline(userId, client.id);
    }
    this.logger.log(`🔌 Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() _client: Socket, @MessageBody() _data: any) {
    return { event: 'pong', timestamp: new Date().toISOString() };
  }

  @SubscribeMessage('user:identify')
  async handleUserIdentify(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { userId: string; token?: string; isAdmin?: boolean },
  ) {
    if (!payload?.userId) {
      return { success: false, message: 'userId required' };
    }

    const authUser = this.authenticateToken(
      payload.token,
      payload.userId,
      payload.isAdmin ? 'ADMIN' : 'USER',
    );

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

    const canJoinAdmin =
      (ADMIN_ROLES.has(authUser.role) || (Boolean(payload.isAdmin) && !this.isProduction())) &&
      (!this.isProduction() || authUser.verifiedJwt);

    if (canJoinAdmin) {
      client.join('admin_room');
    }

    this.logger.log(`Client ${client.id} identified as user ${authUser.id} (${authUser.role})`);
    return { success: true, room, isAdmin: canJoinAdmin };
  }

  @SubscribeMessage('presence:check')
  async handlePresenceCheck(
    @MessageBody() payload: { userIds?: string[] },
  ) {
    const ids = Array.isArray(payload?.userIds) ? payload.userIds.slice(0, 50) : [];
    const status: Record<string, boolean> = {};
    for (const id of ids) {
      if (id) {
        status[id] = await this.isUserOnline(id);
      }
    }
    return { success: true, status };
  }

  @SubscribeMessage('chat:join')
  handleChatJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { propertyId: string; userId?: string },
  ) {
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

  @SubscribeMessage('chat:leave')
  handleChatLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { propertyId: string; userId?: string },
  ) {
    if (payload?.propertyId) {
      client.leave(`chat_${payload.propertyId}`);
      if (payload.userId) {
        client.leave(`chat_${payload.propertyId}_${payload.userId}`);
      }
    }
    return { success: true };
  }

  @SubscribeMessage('chat:typing')
  handleChatTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { propertyId: string; userId?: string; isTyping: boolean; senderName?: string },
  ) {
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

  /** Broadcasts a new or updated chat message to connected participants in real time. */
  emitChatMessage(payload: {
    propertyId: string;
    userId?: string;
    conversationId?: string;
    message?: any;
    isUnlocked?: boolean;
  }) {
    if (!this.server || !payload.propertyId) return;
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

  /** Emits a real-time notification event to a specific user room or all connected clients. */
  emitNotification(payload: {
    id: string;
    userId?: string;
    type: 'message' | 'visit' | 'property' | 'loan' | 'verified';
    title: string;
    body: string;
    time: string;
    unread: boolean;
    screen?: string;
    params?: any;
    createdAt: string;
  }) {
    if (!this.server) return;
    const eventPayload = {
      eventId: `evt_notif_${payload.id}_${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...payload,
    };
    if (payload.userId) {
      this.server.to(`user_${payload.userId}`).emit('notification:new', eventPayload);
    } else {
      this.server.emit('notification:new', eventPayload);
    }
    return eventPayload;
  }

  emitPropertyCreated(property: any) {
    const eventPayload: PropertyCreatedEvent = {
      eventId: `evt_create_${property.id}_${Date.now()}`,
      timestamp: new Date().toISOString(),
      property,
    };

    this.logger.log(
      `📢 Emitting [property:created] to [admin_room] for property: "${property.title}" (${property.id})`,
    );

    this.server.to('admin_room').emit('property:created', eventPayload);
    this.server.emit('property:created:broadcast', eventPayload);

    return eventPayload;
  }

  emitPropertyStatusUpdated(payload: {
    propertyId: string;
    ownerId?: string;
    status: string;
    verified: boolean;
    rejectionReason?: string;
    listingType?: string;
    propertyType?: string;
    title: string;
    message: string;
  }) {
    const eventPayload: PropertyStatusUpdatedEvent = {
      eventId: `evt_status_${payload.propertyId}_${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...payload,
    };

    this.logger.log(
      `📢 Emitting [property:status-updated] for ${payload.propertyId} -> Status: ${payload.status}`,
    );

    if (payload.ownerId) {
      const userRoom = `user_${payload.ownerId}`;
      this.server.to(userRoom).emit('property:status-updated', eventPayload);
      this.logger.log(`Delivered to user room [${userRoom}]`);
    }

    this.server.to('admin_room').emit('property:status-updated', eventPayload);
    this.server.emit('property:status-updated', eventPayload);

    return eventPayload;
  }
}
