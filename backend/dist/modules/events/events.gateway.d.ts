import { OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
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
export declare class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private readonly jwtService;
    private readonly redisService?;
    server: Server;
    private readonly logger;
    private readonly memoryPresenceSockets;
    constructor(jwtService: JwtService, redisService?: RedisService | undefined);
    afterInit(_server: Server): void;
    private isProduction;
    private isDevBypassToken;
    private authenticateToken;
    private markUserOnline;
    private markUserOffline;
    isUserOnline(userId: string): Promise<boolean>;
    handleConnection(client: Socket): Promise<void>;
    handleDisconnect(client: Socket): Promise<void>;
    handlePing(_client: Socket, _data: any): {
        event: string;
        timestamp: string;
    };
    handleUserIdentify(client: Socket, payload: {
        userId: string;
        token?: string;
        isAdmin?: boolean;
    }): Promise<{
        success: boolean;
        message: string;
        room?: undefined;
        isAdmin?: undefined;
    } | {
        success: boolean;
        room: string;
        isAdmin: boolean;
        message?: undefined;
    }>;
    handlePresenceCheck(payload: {
        userIds?: string[];
    }): Promise<{
        success: boolean;
        status: Record<string, boolean>;
    }>;
    handleChatJoin(client: Socket, payload: {
        propertyId: string;
        userId?: string;
    }): {
        success: boolean;
        message: string;
        room?: undefined;
    } | {
        success: boolean;
        room: string;
        message?: undefined;
    };
    handleChatLeave(client: Socket, payload: {
        propertyId: string;
        userId?: string;
    }): {
        success: boolean;
    };
    handleChatTyping(client: Socket, payload: {
        propertyId: string;
        userId?: string;
        isTyping: boolean;
        senderName?: string;
    }): {
        success: boolean;
    };
    emitChatMessage(payload: {
        propertyId: string;
        userId?: string;
        conversationId?: string;
        message?: any;
        isUnlocked?: boolean;
    }): {
        propertyId: string;
        userId?: string;
        conversationId?: string;
        message?: any;
        isUnlocked?: boolean;
        eventId: string;
        timestamp: string;
    } | undefined;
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
    }): {
        id: string;
        userId?: string;
        type: "message" | "visit" | "property" | "loan" | "verified";
        title: string;
        body: string;
        time: string;
        unread: boolean;
        screen?: string;
        params?: any;
        createdAt: string;
        eventId: string;
        timestamp: string;
    } | undefined;
    emitPropertyCreated(property: any): PropertyCreatedEvent;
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
    }): PropertyStatusUpdatedEvent;
}
