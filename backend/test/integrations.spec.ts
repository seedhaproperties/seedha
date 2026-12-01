import { describe, it, expect, beforeEach } from 'vitest';
import crypto from 'crypto';
import { PaymentsService } from '../src/modules/payments/payments.service.js';
import { RedisService } from '../src/modules/redis/redis.service.js';
import { NotificationQueueService } from '../src/modules/jobs/notification-queue.service.js';
import { EventsGateway } from '../src/modules/events/events.gateway.js';

describe('Razorpay, Redis, BullMQ & Socket.IO Integrations', () => {
  describe('Razorpay PaymentsService', () => {
    let service: PaymentsService;
    const savedTxns: any[] = [];

    beforeEach(() => {
      savedTxns.length = 0;
      const fakePrisma: any = {
        isConnected: true,
        user: { findFirst: async () => null, findUnique: async () => null },
        property: { findUnique: async () => null },
        paymentTransaction: {
          findFirst: async ({ where }: any) =>
            savedTxns.find((t) => t.gatewayTxnId === where.gatewayTxnId) || null,
          create: async ({ data }: any) => {
            const row = { id: `txn_row_${savedTxns.length + 1}`, createdAt: new Date(), ...data };
            savedTxns.push(row);
            return row;
          },
          update: async ({ where, data }: any) => {
            const row = savedTxns.find((t) => t.id === where.id);
            if (row) Object.assign(row, data);
            return row;
          },
          updateMany: async () => ({ count: 0 }),
        },
      };
      const fakeEmail: any = { sendPaymentConfirmation: async () => true };
      const fakeNotif: any = {
        sendPaymentNotification: async () => ({ success: true }),
        recordNotification: () => ({}),
      };
      const fakeConfig: any = {
        get: (key: string) => {
          const map: Record<string, string> = {
            RAZORPAY_KEY_ID: 'rzp_test_unit_12345',
            RAZORPAY_KEY_SECRET: 'test_secret_abc123',
            RAZORPAY_WEBHOOK_SECRET: 'test_webhook_secret_xyz',
            NODE_ENV: 'test',
          };
          return map[key] || '';
        },
      };

      service = new PaymentsService(fakePrisma, fakeEmail, fakeNotif, fakeConfig);
    });

    it('creates Razorpay test order and exposes only public Key ID', async () => {
      const cfg = service.getPublicConfig();
      expect(cfg.mode).toBe('test');
      expect(cfg.keyId).toBe('rzp_test_unit_12345');

      const order = await service.createOrder({
        amount: 799,
        purpose: 'OWNER_VERIFICATION',
        customerName: 'Rahul',
        customerPhone: '+919876543210',
      });
      expect(order.success).toBe(true);
      expect(order.amountInPaise).toBe(79900);
      expect(order.keyId).toBe('rzp_test_unit_12345');
    });

    it('verifies valid Razorpay HMAC-SHA256 signature and rejects invalid signature', async () => {
      const orderId = 'order_test_001';
      const payId = 'pay_test_001';
      const validSig = crypto
        .createHmac('sha256', 'test_secret_abc123')
        .update(`${orderId}|${payId}`)
        .digest('hex');

      const ok = await service.verifyPayment({
        orderId,
        paymentTxnId: payId,
        signature: validSig,
        amount: 799,
        purpose: 'OWNER_VERIFICATION',
        customerName: 'Rahul',
        customerPhone: '+919876543210',
      });
      expect(ok.success).toBe(true);
      expect(ok.signatureVerified).toBe(true);
      expect(savedTxns[0].paymentStatus).toBe('SUCCESS');

      await expect(
        service.verifyPayment({
          orderId,
          paymentTxnId: 'pay_test_bad',
          signature: 'tampered_sig',
          amount: 799,
          purpose: 'OWNER_VERIFICATION',
          customerName: 'Rahul',
          customerPhone: '+919876543210',
        }),
      ).rejects.toThrow(/Invalid Razorpay payment signature/);

      expect(savedTxns.some((t) => t.gatewayTxnId === 'pay_test_bad' && t.paymentStatus === 'FAILED')).toBe(true);
    });

    it('records cancelled payments and verifies webhook signatures', async () => {
      const cancelled = await service.cancelPayment({
        orderId: 'order_cancel_1',
        amount: 99,
        purpose: 'CHAT_UNLOCK',
        customerName: 'Murali',
        customerPhone: '+919876543210',
      });
      expect(cancelled.transaction.status).toBe('CANCELLED');

      const webhookBody = JSON.stringify({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_wh_fail_1',
              order_id: 'order_wh_1',
              amount: 9900,
              contact: '+919876543210',
              error_description: 'Insufficient funds',
            },
          },
        },
      });
      const validWebhookSig = crypto
        .createHmac('sha256', 'test_webhook_secret_xyz')
        .update(webhookBody)
        .digest('hex');

      const res = await service.handleWebhook(JSON.parse(webhookBody), validWebhookSig, webhookBody);
      expect(res.paymentStatus).toBe('FAILED');
      expect(savedTxns.some((t) => t.gatewayTxnId === 'pay_wh_fail_1' && t.paymentStatus === 'FAILED')).toBe(true);

      await expect(
        service.handleWebhook(JSON.parse(webhookBody), 'wrong_sig', webhookBody),
      ).rejects.toThrow(/Invalid Razorpay webhook signature/);
    });
  });

  describe('RedisService & BullMQ Queue Fallback', () => {
    it('supports caching, prefix invalidation, rate limiting, and set presence cleanly', async () => {
      const redis = new RedisService({ get: () => undefined } as any);
      await redis.setJson('props:list:all', { total: 3 }, 60);
      await redis.setJson('props:item:1', { id: '1' }, 60);
      expect((await redis.getJson<any>('props:list:all'))?.total).toBe(3);

      const deleted = await redis.delByPrefix('props:');
      expect(deleted).toBe(2);
      expect(await redis.getJson('props:list:all')).toBeNull();

      const r1 = await redis.incrWithTtl('ratelimit:test:ip', 60);
      const r2 = await redis.incrWithTtl('ratelimit:test:ip', 60);
      expect(r1.count).toBe(1);
      expect(r2.count).toBe(2);

      await redis.sadd('presence:sockets:u1', 'sock_1');
      expect(await redis.smembers('presence:sockets:u1')).toEqual(['sock_1']);
      await redis.srem('presence:sockets:u1', 'sock_1');
      expect(await redis.smembers('presence:sockets:u1')).toEqual([]);

      let executed = false;
      const queue = new NotificationQueueService(redis);
      const qRes = await queue.enqueue('test-job', { ok: true }, async () => {
        executed = true;
      });
      expect(qRes.driver).toBe('async-fallback');
      expect(executed).toBe(true);
    });
  });

  describe('EventsGateway Socket.IO Auth, Presence & Typing', () => {
    it('enforces JWT authentication in production and tracks presence/typing events', async () => {
      const emitted: Array<{ room?: string; event: string; payload: any }> = [];
      const joinedRooms = new Set<string>();
      const fakeJwt: any = {
        verify: (token: string) => {
          if (token === 'valid_admin_jwt') {
            return { sub: 'admin_1', email: 'admin@seedha.com', role: 'ADMIN' };
          }
          throw new Error('invalid token');
        },
      };
      const redis = new RedisService({ get: () => undefined } as any);
      const gateway = new EventsGateway(fakeJwt, redis);
      gateway.server = {
        emit: (event: string, payload: any) => emitted.push({ event, payload }),
        to: (room: string) => ({
          emit: (event: string, payload: any) => emitted.push({ room, event, payload }),
        }),
      } as any;

      const prevEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        const spoofedSocket: any = {
          id: 'sock_spoof',
          handshake: { auth: { token: 'admin_token', isAdmin: true }, headers: {}, query: {} },
          data: {},
          join: (r: string) => joinedRooms.add(r),
          emit: (event: string, payload: any) => emitted.push({ event, payload }),
        };
        await gateway.handleConnection(spoofedSocket);
        expect(joinedRooms.has('admin_room')).toBe(false);
        expect(joinedRooms.has('public_room')).toBe(true);

        joinedRooms.clear();
        const adminSocket: any = {
          id: 'sock_admin',
          handshake: { auth: { token: 'valid_admin_jwt' }, headers: {}, query: {} },
          data: {},
          join: (r: string) => joinedRooms.add(r),
          emit: (event: string, payload: any) => emitted.push({ event, payload }),
          to: (room: string) => ({
            emit: (event: string, payload: any) => emitted.push({ room, event, payload }),
          }),
        };
        await gateway.handleConnection(adminSocket);
        expect(joinedRooms.has('admin_room')).toBe(true);
        expect(await gateway.isUserOnline('admin_1')).toBe(true);

        gateway.handleChatTyping(adminSocket, {
          propertyId: 'prop_1',
          isTyping: true,
          senderName: 'Admin',
        });
        expect(
          emitted.some((e) => e.room === 'chat_prop_1' && e.event === 'chat:typing' && e.payload.isTyping === true),
        ).toBe(true);

        await gateway.handleDisconnect(adminSocket);
        expect(await gateway.isUserOnline('admin_1')).toBe(false);
      } finally {
        process.env.NODE_ENV = prevEnv;
      }
    });
  });
});
