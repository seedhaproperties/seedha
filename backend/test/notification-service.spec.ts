import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { FirebaseNotificationService } from '../src/modules/firebase-notification/firebase-notification.service.js';
import { mockDb } from '../src/common/mock-db.js';

describe('FirebaseNotificationService Real-Time Feed', () => {
  let service: FirebaseNotificationService;
  const emittedNotifications: any[] = [];
  const originalSaveToDisk = mockDb.saveToDisk.bind(mockDb);

  beforeEach(() => {
    mockDb.saveToDisk = () => {};
    mockDb.notifications = [];
    mockDb.readNotificationIds = {};
    mockDb.siteVisits = [];
    mockDb.chatConversations = [];
    mockDb.chatUnlocks = [];
    emittedNotifications.length = 0;

    const fakeConfig: any = { get: () => undefined };
    const fakePrisma: any = { isConnected: false };
    const fakeGateway: any = {
      emitNotification: (payload: any) => {
        emittedNotifications.push(payload);
        return payload;
      },
    };

    service = new FirebaseNotificationService(fakeConfig, fakePrisma, fakeGateway);
  });

  afterAll(() => {
    mockDb.saveToDisk = originalSaveToDisk;
  });

  it('returns empty feed with no dummy welcome-1 entry when there is no activity', async () => {
    const feed = await service.getUserNotificationFeed('user_real_1');
    expect(feed).toEqual([]);
  });

  it('filters out E2E and test property artifacts from notifications feed', async () => {
    service.recordNotification({
      userId: 'user_real_1',
      type: 'verified',
      title: 'Property Verified',
      body: 'Socket E2E Villa 1795430553757 (₹48,000/mo) is available in Hyderabad.',
    });
    service.recordNotification({
      userId: 'user_real_1',
      type: 'property',
      title: 'New Property in MDR072',
      body: 'krishan listed jhon pent house.',
    });
    service.recordNotification({
      userId: 'user_real_1',
      type: 'visit',
      title: 'Site Visit Confirmed',
      body: 'Visit for Jubilee Hills Villa confirmed for tomorrow 10:00 AM.',
      screen: 'bookVisit',
    });

    const feed = await service.getUserNotificationFeed('user_real_1');
    expect(feed).toHaveLength(1);
    expect(feed[0].title).toBe('Site Visit Confirmed');
  });

  it('emits real-time notification via EventsGateway and persists read/unread state', async () => {
    const created = service.recordNotification({
      userId: 'user_real_2',
      type: 'message',
      title: 'Reply from Venkatesh Rao',
      body: 'Yes, this flat is available this weekend.',
      screen: 'chat',
    });

    expect(emittedNotifications).toHaveLength(1);
    expect(emittedNotifications[0].id).toBe(created.id);

    let feed = await service.getUserNotificationFeed('user_real_2');
    expect(feed).toHaveLength(1);
    expect(feed[0].unread).toBe(true);

    service.markNotificationRead('user_real_2', created.id);
    feed = await service.getUserNotificationFeed('user_real_2');
    expect(feed[0].unread).toBe(false);

    const second = service.recordNotification({
      userId: 'user_real_2',
      type: 'loan',
      title: 'Payment Successful',
      body: '₹99 payment verified.',
      screen: 'payments',
    });
    service.markAllNotificationsRead('user_real_2', [second.id]);
    feed = await service.getUserNotificationFeed('user_real_2');
    expect(feed.every((item) => item.unread === false)).toBe(true);
  });
});
