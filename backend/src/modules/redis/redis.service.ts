import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

interface MemoryEntry {
  value: string;
  expiresAt: number | null;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private ready = false;
  private loggedOfflineFallback = false;

  private readonly memoryKv = new Map<string, MemoryEntry>();
  private readonly memorySets = new Map<string, Set<string>>();

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    if ((process.env.NODE_ENV || '').toLowerCase() === 'test') {
      return;
    }

    const redisUrl =
      this.configService.get<string>('REDIS_URL') || process.env.REDIS_URL || '';
    const redisHost =
      this.configService.get<string>('REDIS_HOST') || process.env.REDIS_HOST || '';
    const redisPort = Number(
      this.configService.get<string>('REDIS_PORT') || process.env.REDIS_PORT || 6379,
    );

    const target = redisUrl.trim()
      ? redisUrl.trim()
      : redisHost.trim()
        ? `redis://${redisHost.trim()}:${redisPort}`
        : '';

    if (!target) {
      this.logger.log('ℹ️ REDIS_URL not set; using in-memory store for cache/OTP/presence/rate-limiting.');
      return;
    }

    try {
      this.client = new Redis(target, {
        lazyConnect: true,
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
        connectTimeout: 3000,
        retryStrategy: (times: number) => {
          if (times > 2) {
            return null; // Stop retrying if Redis server is not running locally
          }
          return Math.min(times * 500, 1500);
        },
      });

      this.client.on('ready', () => {
        this.ready = true;
        this.loggedOfflineFallback = false;
        this.logger.log('🟥 Connected to Redis successfully');
      });

      this.client.on('close', () => {
        this.ready = false;
      });

      this.client.on('error', (err: Error) => {
        this.ready = false;
        if (!this.loggedOfflineFallback) {
          this.loggedOfflineFallback = true;
          this.logger.warn(
            `Redis unavailable (${err.message}); falling back seamlessly to in-memory cache/OTP/rate-limiting.`,
          );
        }
      });

      await this.client.connect();
    } catch (err: any) {
      this.ready = false;
      if (!this.loggedOfflineFallback) {
        this.loggedOfflineFallback = true;
        this.logger.warn(
          `Redis connection skipped (${err?.message || 'unreachable'}); using in-memory store.`,
        );
      }
      if (this.client) {
        this.client.disconnect();
        this.client = null;
      }
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
      this.client = null;
      this.ready = false;
    }
  }

  public isReady(): boolean {
    return this.ready && !!this.client && this.client.status === 'ready';
  }

  public getConnectionOptions(): Record<string, any> | null {
    if (!this.isReady() || !this.client) return null;
    const opts = this.client.options;
    return {
      host: opts.host || '127.0.0.1',
      port: opts.port || 6379,
      password: opts.password,
      username: opts.username,
      db: opts.db || 0,
      tls: opts.tls,
      maxRetriesPerRequest: null,
    };
  }

  private purgeIfExpired(key: string) {
    const entry = this.memoryKv.get(key);
    if (entry && entry.expiresAt !== null && Date.now() > entry.expiresAt) {
      this.memoryKv.delete(key);
      return true;
    }
    return false;
  }

  async get(key: string): Promise<string | null> {
    if (this.isReady() && this.client) {
      try {
        return await this.client.get(key);
      } catch {}
    }
    this.purgeIfExpired(key);
    return this.memoryKv.get(key)?.value ?? null;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.isReady() && this.client) {
      try {
        if (ttlSeconds && ttlSeconds > 0) {
          await this.client.set(key, value, 'EX', Math.ceil(ttlSeconds));
        } else {
          await this.client.set(key, value);
        }
        return;
      } catch {}
    }
    this.memoryKv.set(key, {
      value,
      expiresAt: ttlSeconds && ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null,
    });
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson(key: string, data: unknown, ttlSeconds?: number): Promise<void> {
    await this.set(key, JSON.stringify(data), ttlSeconds);
  }

  async del(key: string): Promise<void> {
    if (this.isReady() && this.client) {
      try {
        await this.client.del(key);
      } catch {}
    }
    this.memoryKv.delete(key);
  }

  async delByPrefix(prefix: string): Promise<number> {
    let deleted = 0;
    if (this.isReady() && this.client) {
      try {
        let cursor = '0';
        do {
          const [nextCursor, keys] = await this.client.scan(
            cursor,
            'MATCH',
            `${prefix}*`,
            'COUNT',
            100,
          );
          cursor = nextCursor;
          if (keys.length > 0) {
            deleted += await this.client.del(...keys);
          }
        } while (cursor !== '0');
      } catch {}
    }
    for (const k of Array.from(this.memoryKv.keys())) {
      if (k.startsWith(prefix)) {
        this.memoryKv.delete(k);
        deleted++;
      }
    }
    return deleted;
  }

  async incrWithTtl(
    key: string,
    windowSeconds: number,
  ): Promise<{ count: number; ttlRemaining: number }> {
    const windowSec = Math.max(1, Math.ceil(windowSeconds));
    if (this.isReady() && this.client) {
      try {
        const count = await this.client.incr(key);
        if (count === 1) {
          await this.client.expire(key, windowSec);
        }
        const ttl = await this.client.ttl(key);
        return { count, ttlRemaining: ttl > 0 ? ttl : windowSec };
      } catch {}
    }

    this.purgeIfExpired(key);
    const existing = this.memoryKv.get(key);
    const nextCount = existing ? Number(existing.value || 0) + 1 : 1;
    const expiresAt = existing?.expiresAt ?? Date.now() + windowSec * 1000;
    this.memoryKv.set(key, { value: String(nextCount), expiresAt });
    const ttlRemaining = Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000));
    return { count: nextCount, ttlRemaining };
  }

  async sadd(key: string, member: string, ttlSeconds?: number): Promise<void> {
    if (this.isReady() && this.client) {
      try {
        await this.client.sadd(key, member);
        if (ttlSeconds && ttlSeconds > 0) {
          await this.client.expire(key, Math.ceil(ttlSeconds));
        }
      } catch {}
    }
    let set = this.memorySets.get(key);
    if (!set) {
      set = new Set<string>();
      this.memorySets.set(key, set);
    }
    set.add(member);
  }

  async srem(key: string, member: string): Promise<void> {
    if (this.isReady() && this.client) {
      try {
        await this.client.srem(key, member);
      } catch {}
    }
    const set = this.memorySets.get(key);
    if (set) {
      set.delete(member);
      if (set.size === 0) {
        this.memorySets.delete(key);
      }
    }
  }

  async smembers(key: string): Promise<string[]> {
    if (this.isReady() && this.client) {
      try {
        return await this.client.smembers(key);
      } catch {}
    }
    return Array.from(this.memorySets.get(key) || []);
  }
}
