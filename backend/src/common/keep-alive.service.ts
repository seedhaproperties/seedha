import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';

@Injectable()
export class KeepAliveService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('KeepAliveService');
  private intervalId: NodeJS.Timeout | null = null;

  onModuleInit() {
    const isProduction =
      process.env.NODE_ENV === 'production' ||
      Boolean(process.env.RENDER) ||
      Boolean(process.env.RENDER_EXTERNAL_URL);

    // Keep Render container warm: Render free tier spins down after 15m of inactivity.
    // Self-ping every 14 minutes (840,000 ms) so the backend stays permanently awake.
    const pingIntervalMs = 14 * 60 * 1000;
    const targetUrl =
      process.env.RENDER_EXTERNAL_URL ||
      process.env.SERVER_URL ||
      'https://seedha-backend-hpol.onrender.com';

    this.logger.log(`[KeepAlive] Service initialized for target: ${targetUrl}`);

    // Initial ping after 30 seconds to confirm network connectivity
    setTimeout(() => {
      this.pingServer(targetUrl);
    }, 30000);

    // Recurring keep-alive heartbeat
    this.intervalId = setInterval(() => {
      this.pingServer(targetUrl);
    }, pingIntervalMs);
  }

  private async pingServer(baseUrl: string) {
    const cleanUrl = baseUrl.replace(/\/+$/, '');
    const pingUrl = `${cleanUrl}/`;

    try {
      const response = await fetch(pingUrl, {
        method: 'GET',
        headers: { 'User-Agent': 'SeedhaProperties-KeepAlive/1.0' },
      });
      if (response.ok) {
        this.logger.log(`[KeepAlive] Heartbeat ping succeeded: ${pingUrl} (${response.status})`);
      } else {
        this.logger.warn(`[KeepAlive] Heartbeat ping returned status ${response.status}`);
      }
    } catch (err: any) {
      // Non-fatal: if network is temporarily unreachable, it will retry on the next interval
      this.logger.warn(`[KeepAlive] Heartbeat ping failed: ${err?.message}`);
    }
  }

  onModuleDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
