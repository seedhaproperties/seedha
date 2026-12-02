import { describe, it, expect, beforeEach } from 'vitest';
import { PropertiesService } from '../src/modules/properties/properties.service.js';
import { AdminService } from '../src/modules/admin/admin.service.js';
import { RedisService } from '../src/modules/redis/redis.service.js';
import { mockDb } from '../src/common/mock-db.js';

describe('Admin Property Approval to Explore Recent Posts Workflow', () => {
  let propertiesService: PropertiesService;
  let adminService: AdminService;
  let redisService: RedisService;
  const dbRows: any[] = [];
  const emittedEvents: any[] = [];

  beforeEach(() => {
    dbRows.length = 0;
    emittedEvents.length = 0;
    mockDb.properties = [];
    mockDb.saveToDisk = () => {};

    const fakePrisma: any = {
      isConnected: true,
      property: {
        create: async ({ data }: any) => {
          const row = {
            id: `db_prop_${dbRows.length + 1}`,
            ...data,
            verified: false,
            publishedAt: null,
            verifiedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          dbRows.unshift(row);
          return row;
        },
        findUnique: async ({ where }: any) => dbRows.find((r) => r.id === where.id) || null,
        findMany: async ({ where }: any) => {
          const allowedStatuses = where?.status?.in || (where?.status ? [where.status] : null);
          return dbRows.filter((r) => {
            if (allowedStatuses && !allowedStatuses.includes(r.status)) return false;
            if (where?.listingType && r.listingType !== where.listingType) return false;
            return true;
          });
        },
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const r of dbRows) {
            if (r.id === where.id) {
              Object.assign(r, data);
              count++;
            }
          }
          return { count };
        },
        deleteMany: async ({ where }: any) => {
          const idx = dbRows.findIndex((r) => r.id === where.id);
          if (idx >= 0) dbRows.splice(idx, 1);
          return { count: idx >= 0 ? 1 : 0 };
        },
      },
    };

    const fakeCloudinary: any = {
      uploadImage: async (url: string) => ({ url, publicId: 'pub_1' }),
      deleteMultipleImages: async () => {},
    };
    const fakeGateway: any = {
      emitPropertyCreated: (p: any) => emittedEvents.push({ type: 'created', p }),
      emitPropertyStatusUpdated: (p: any) => emittedEvents.push({ type: 'status', p }),
    };
    const fakeNotif: any = {
      sendPropertyStatusNotification: async () => ({ success: true }),
    };

    redisService = new RedisService({ get: () => undefined } as any);
    propertiesService = new PropertiesService(fakePrisma, fakeCloudinary, fakeGateway, redisService);
    adminService = new AdminService(fakePrisma, fakeCloudinary, fakeGateway, fakeNotif, redisService);
  });

  it('keeps PENDING property hidden until Admin approves, invalidates cache, and shows approved property in Explore', async () => {
    // 1. User posts property -> saved in PostgreSQL with SUBMITTED/PENDING status
    const created = await propertiesService.create(
      {
        title: 'Sunrise 3BHK Villa',
        description: 'Spacious villa',
        listingType: 'BUY' as any,
        propertyType: 'villa',
        price: 12500000,
        location: 'Jubilee Hills',
        city: 'Hyderabad',
        ownerName: 'Murali',
        ownerPhone: '+919876543210',
        images: ['https://example.com/villa.jpg'],
      } as any,
      'user_1',
    );

    expect(dbRows[0].status).toBe('SUBMITTED');

    // 2. Before approval, public Explore listing must NOT include it (and primes cache)
    const beforeApprove = await propertiesService.findAll({});
    expect(beforeApprove.properties.some((p: any) => p.id === created.id)).toBe(false);

    // 3. Admin approves -> updates PostgreSQL to PUBLISHED, invalidates Redis cache, emits Socket.IO
    await adminService.verifyAndPublishProperty(created.id);
    expect(dbRows[0].status).toBe('PUBLISHED');
    expect(dbRows[0].verified).toBe(true);
    expect(emittedEvents.some((e) => e.type === 'status' && e.p.status === 'PUBLISHED')).toBe(true);

    // 4. Explore & Buy category now immediately show the approved property (cache invalidated)
    const afterApprove = await propertiesService.findAll({});
    expect(afterApprove.properties.some((p: any) => p.id === created.id)).toBe(true);

    const buyList = await propertiesService.findAll({ type: 'buy' });
    expect(buyList.properties.some((p: any) => p.id === created.id)).toBe(true);
  });

  it('keeps rejected properties hidden from Explore and public listings', async () => {
    const created = await propertiesService.create(
      {
        title: 'Rejected Studio',
        listingType: 'RENT' as any,
        propertyType: 'apartment',
        price: 18000,
        location: 'Madhapur',
        city: 'Hyderabad',
        ownerName: 'Test',
        ownerPhone: '+919876543211',
      } as any,
      'user_2',
    );

    await adminService.rejectProperty(created.id, { reason: 'Incomplete docs' });
    expect(dbRows[0].status).toBe('REJECTED');

    const explore = await propertiesService.findAll({});
    expect(explore.properties.some((p: any) => p.id === created.id)).toBe(false);
  });
});
