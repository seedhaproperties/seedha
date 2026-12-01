import { describe, it, expect, beforeEach } from 'vitest';
import { ChatService } from '../src/modules/chat/chat.service.js';
import { mockDb } from '../src/common/mock-db.js';

describe('ChatService Backend', () => {
  let service: ChatService;
  const emittedEvents: any[] = [];

  beforeEach(() => {
    mockDb.chatConversations = [];
    mockDb.chatUnlocks = [];
    emittedEvents.length = 0;

    const fakePrisma: any = { isConnected: false };
    const fakeEmail: any = { sendPropertyEnquiry: async () => {} };
    const fakeNotif: any = { sendPropertyEnquiryNotification: async () => {} };
    const fakeGateway: any = {
      emitChatMessage: (payload: any) => {
        emittedEvents.push(payload);
        return payload;
      },
    };

    service = new ChatService(fakePrisma, fakeEmail, fakeNotif, fakeGateway);
  });

  it('starts locked for a new property conversation', async () => {
    const status = await service.getChatStatus('fm-1', 'user_test_1');
    expect(status.isUnlocked).toBe(false);
    expect(status.unlockFee).toBe(99);
  });

  it('unlocks direct chat, stores system message, and persists unlock state', async () => {
    const unlockRes = await service.unlockChat(
      {
        propertyId: 'fm-1',
        amount: 99,
        paymentTxnId: 'TXN_99_TEST',
        ownerName: 'Venkatesh Rao',
      },
      'user_test_1',
    );

    expect(unlockRes.success).toBe(true);
    expect(unlockRes.isUnlocked).toBe(true);
    expect(unlockRes.paidTxnId).toBe('TXN_99_TEST');

    const status = await service.getChatStatus('fm-1', 'user_test_1');
    expect(status.isUnlocked).toBe(true);
    expect(status.paidTxnId).toBe('TXN_99_TEST');

    const conv = await service.getConversation('fm-1', 'user_test_1');
    expect(conv).toBeDefined();
    expect(conv?.isUnlocked).toBe(true);
    expect(conv?.messages.some((m: any) => m.text.includes('Chat unlocked'))).toBe(true);
    expect(emittedEvents.some((e) => e.isUnlocked === true)).toBe(true);
  });

  it('saves user text & photo messages, generates owner reply, and emits socket events', async () => {
    const res = await service.sendMessage(
      {
        propertyId: 'spotlight-1',
        text: 'Can I book a token advance?',
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/room.jpg',
        senderName: 'Murali',
        senderType: 'USER',
        ownerName: 'Venkatesh Rao',
      },
      'user_test_2',
    );

    expect(res.success).toBe(true);
    expect(res.userMessage.text).toBe('Can I book a token advance?');
    expect(res.userMessage.imageUrl).toBe('https://res.cloudinary.com/demo/image/upload/room.jpg');
    expect(res.ownerReply).toBeDefined();
    expect(res.ownerReply.isPaymentPrompt).toBe(true);
    expect(res.ownerReply.paymentAmount).toBe(2000);
    expect(emittedEvents.length).toBe(2);

    const markRes = await service.markPaymentCompleted(
      {
        propertyId: 'spotlight-1',
        messageId: res.ownerReply.id,
        paymentTxnId: 'TXN_ESCROW_2000',
        amount: 2000,
      },
      'user_test_2',
    );
    expect(markRes.success).toBe(true);
    expect(markRes.paymentStatus).toBe('COMPLETED');

    const conv = await service.getConversation('spotlight-1', 'user_test_2');
    const updatedPrompt = conv?.messages.find((m: any) => m.id === res.ownerReply.id);
    expect(updatedPrompt?.paymentStatus).toBe('COMPLETED');
  });

  it('lists conversations for the user', async () => {
    await service.sendMessage(
      {
        propertyId: 'fm-2',
        text: 'Hello, is this room available?',
        propertyTitle: '3 BHK Flat',
      },
      'user_list_1',
    );

    const list = await service.listConversations('user_list_1');
    expect(list.length).toBe(1);
    expect(list[0].propertyId).toBe('fm-2');
    expect(list[0].lastMessage).toBeDefined();
  });
});
