import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import { RedisService } from '../redis/redis.service.js';

export type NotificationJobHandler = (payload: any) => Promise<any>;

@Injectable()
export class NotificationQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationQueueService.name);
  private readonly queueName = 'seedha-notifications';
  private queue: Queue | null = null;
  private worker: Worker | null = null;
  private readonly handlers = new Map<string, NotificationJobHandler>();

  constructor(private readonly redisService: RedisService) {}

  onModuleInit() {
    const conn = this.redisService.getConnectionOptions();
    if (!conn) {
      this.logger.log('ℹ️ BullMQ running in direct async fallback mode (Redis not connected).');
      return;
    }

    try {
      this.queue = new Queue(this.queueName, {
        connection: conn,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: 100,
          removeOnFail: 200,
        },
      });

      this.worker = new Worker(
        this.queueName,
        async (job: Job) => {
          const handler = this.handlers.get(job.name);
          if (!handler) {
            this.logger.warn(`No BullMQ handler registered for job [${job.name}]`);
            return null;
          }
          return handler(job.data);
        },
        { connection: conn, concurrency: 5 },
      );

      this.worker.on('failed', (job, err) => {
        this.logger.warn(`BullMQ job [${job?.name}:${job?.id}] failed: ${err?.message}`);
      });

      this.logger.log(`🐂 BullMQ queue & worker initialized for [${this.queueName}]`);
    } catch (err: any) {
      this.logger.warn(`BullMQ setup fallback: ${err?.message}`);
      this.queue = null;
      this.worker = null;
    }
  }

  async onModuleDestroy() {
    if (this.worker) {
      await this.worker.close().catch(() => {});
      this.worker = null;
    }
    if (this.queue) {
      await this.queue.close().catch(() => {});
      this.queue = null;
    }
  }

  registerHandler(jobName: string, handler: NotificationJobHandler) {
    this.handlers.set(jobName, handler);
  }

  async enqueue(jobName: string, payload: any, directFallback?: () => Promise<any>) {
    if (this.queue && this.redisService.isReady()) {
      try {
        await this.queue.add(jobName, payload);
        return { queued: true, driver: 'bullmq' };
      } catch (err: any) {
        this.logger.warn(`BullMQ enqueue fallback for [${jobName}]: ${err?.message}`);
      }
    }

    const handler = directFallback || (async () => this.handlers.get(jobName)?.(payload));
    void Promise.resolve()
      .then(() => handler())
      .catch((err: any) =>
        this.logger.warn(`Background job [${jobName}] fallback error: ${err?.message}`),
      );
    return { queued: false, driver: 'async-fallback' };
  }
}
