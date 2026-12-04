import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import { getHost } from './api';

export interface PropertyStatusEvent {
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

export interface ChatMessageEvent {
  eventId: string;
  timestamp: string;
  propertyId: string;
  userId?: string;
  conversationId?: string;
  message?: any;
  isUnlocked?: boolean;
}

export interface NotificationSocketEvent {
  eventId?: string;
  id: string;
  userId?: string;
  type: 'message' | 'visit' | 'property' | 'loan' | 'verified';
  title: string;
  body: string;
  time: string;
  unread: boolean;
  screen?: string;
  params?: any;
  createdAt?: string;
}

export interface ChatTypingEvent {
  propertyId: string;
  userId?: string;
  isTyping: boolean;
  senderName?: string;
  timestamp?: string;
}

export interface PresenceUpdateEvent {
  userId: string;
  online: boolean;
  lastSeen?: string;
}

type PropertyStatusListener = (event: PropertyStatusEvent) => void;
type ChatMessageListener = (event: ChatMessageEvent) => void;
type NotificationListener = (event: NotificationSocketEvent) => void;
type TypingListener = (event: ChatTypingEvent) => void;
type PresenceListener = (event: PresenceUpdateEvent) => void;

export const PRODUCTION_SOCKET_URL = 'https://seedha-backend-hpol.onrender.com';

class UserSocketService {
  private socket: Socket | null = null;
  private statusListeners = new Set<PropertyStatusListener>();
  private chatListeners = new Set<ChatMessageListener>();
  private notificationListeners = new Set<NotificationListener>();
  private typingListeners = new Set<TypingListener>();
  private presenceListeners = new Set<PresenceListener>();
  private processedEvents = new Set<string>();

  public getSocketUrl(): string {
    // 1. Explicit environment variable
    if (process.env.EXPO_PUBLIC_SOCKET_URL && process.env.EXPO_PUBLIC_SOCKET_URL.trim() !== '') {
      const raw = process.env.EXPO_PUBLIC_SOCKET_URL.replace(/\/+$/, '');
      if (raw.includes('localhost') || raw.includes('127.0.0.1')) {
        const host = getHost();
        return raw.replace('localhost', host).replace('127.0.0.1', host);
      }
      return raw;
    }

    // 2. Localhost web dev with local flag
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1') &&
      process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND === 'true'
    ) {
      return `http://${window.location.hostname}:4000`;
    }

    // 3. Fallback to production Render socket
    return PRODUCTION_SOCKET_URL;
  }

  public connect(userId?: string, token?: string): Socket {
    if (this.socket && this.socket.connected) {
      if (userId) {
        this.socket.emit('user:identify', { userId, token });
      }
      return this.socket;
    }

    const serverUrl = this.getSocketUrl();

    this.socket = io(serverUrl, {
      transports: ['polling', 'websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      auth: {
        token: token || 'dev-user-token',
        userId: userId || 'user_guest',
        role: 'USER',
      },
    });

    this.socket.on('connect', () => {
      console.log('⚡ [UserSocket] Connected to NestJS Socket.IO Server:', this.socket?.id);
      if (userId) {
        this.socket?.emit('user:identify', { userId, token });
      }
    });

    this.socket.on('disconnect', (reason: any) => {
      console.log('🔌 [UserSocket] Disconnected:', reason);
    });

    this.socket.on('property:status-updated', (payload: PropertyStatusEvent) => {
      if (!payload || !payload.propertyId) return;
      if (this.isDuplicate(payload.eventId)) return;

      console.log('📢 [UserSocket] Property status update received:', payload.title, payload.status);

      this.statusListeners.forEach((listener) => {
        try {
          listener(payload);
        } catch (e) {
          console.error('[UserSocket] Listener execution error:', e);
        }
      });
    });

    this.socket.on('chat:new-message', (payload: ChatMessageEvent) => {
      if (!payload || !payload.propertyId) return;
      if (this.isDuplicate(payload.eventId)) return;

      this.chatListeners.forEach((listener) => {
        try {
          listener(payload);
        } catch (e) {
          console.error('[UserSocket] Chat listener execution error:', e);
        }
      });
    });

    this.socket.on('notification:new', (payload: NotificationSocketEvent) => {
      if (!payload || !payload.id) return;
      if (this.isDuplicate(payload.eventId || payload.id)) return;

      this.notificationListeners.forEach((listener) => {
        try {
          listener(payload);
        } catch (e) {
          console.error('[UserSocket] Notification listener execution error:', e);
        }
      });
    });

    this.socket.on('chat:typing', (payload: ChatTypingEvent) => {
      if (!payload || !payload.propertyId) return;
      this.typingListeners.forEach((listener) => {
        try {
          listener(payload);
        } catch {}
      });
    });

    this.socket.on('presence:update', (payload: PresenceUpdateEvent) => {
      if (!payload || !payload.userId) return;
      this.presenceListeners.forEach((listener) => {
        try {
          listener(payload);
        } catch {}
      });
    });

    return this.socket;
  }

  private isDuplicate(eventId?: string): boolean {
    if (!eventId) return false;
    if (this.processedEvents.has(eventId)) return true;
    this.processedEvents.add(eventId);
    if (this.processedEvents.size > 200) {
      const oldest = Array.from(this.processedEvents).slice(0, 50);
      oldest.forEach((id) => this.processedEvents.delete(id));
    }
    return false;
  }

  public onStatusUpdated(listener: PropertyStatusListener): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public joinChatRoom(propertyId: string, userId?: string) {
    if (!propertyId) return;
    const sock = this.connect(userId);
    sock.emit('chat:join', { propertyId, userId });
  }

  public leaveChatRoom(propertyId: string, userId?: string) {
    if (this.socket && propertyId) {
      this.socket.emit('chat:leave', { propertyId, userId });
    }
  }

  public onChatMessage(listener: ChatMessageListener): () => void {
    this.chatListeners.add(listener);
    return () => {
      this.chatListeners.delete(listener);
    };
  }

  public onNotification(listener: NotificationListener): () => void {
    this.notificationListeners.add(listener);
    return () => {
      this.notificationListeners.delete(listener);
    };
  }

  public emitTyping(propertyId: string, userId: string | undefined, isTyping: boolean, senderName?: string) {
    if (this.socket && this.socket.connected && propertyId) {
      this.socket.emit('chat:typing', { propertyId, userId, isTyping, senderName });
    }
  }

  public onTyping(listener: TypingListener): () => void {
    this.typingListeners.add(listener);
    return () => {
      this.typingListeners.delete(listener);
    };
  }

  public onPresenceUpdate(listener: PresenceListener): () => void {
    this.presenceListeners.add(listener);
    return () => {
      this.presenceListeners.delete(listener);
    };
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const userSocket = new UserSocketService();
