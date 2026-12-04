import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RedisService } from './redis.service.js';

export const RATE_LIMIT_KEY = 'rateLimitConfig';

export interface RateLimitConfig {
  max: number;
  windowSeconds: number;
}

export const RateLimit = (max: number, windowSeconds: number) =>
  SetMetadata(RATE_LIMIT_KEY, { max, windowSeconds } satisfies RateLimitConfig);

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly redisService: RedisService,
    private readonly reflector?: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if ((process.env.NODE_ENV || '').toLowerCase() === 'test') {
      return true;
    }

    const custom = this.reflector?.getAllAndOverride<RateLimitConfig>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const max =
      custom?.max ?? Number(process.env.RATE_LIMIT_MAX_REQUESTS || 60);
    const windowSeconds =
      custom?.windowSeconds ?? Number(process.env.RATE_LIMIT_WINDOW_SECONDS || 60);

    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    const forwarded = request.headers?.['x-forwarded-for'];
    const rawIp =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]) ||
      request.ip ||
      request.socket?.remoteAddress ||
      'unknown';
    const routeKey = `${request.method}:${request.route?.path || request.url || 'route'}`;
    const key = `ratelimit:${routeKey}:${String(rawIp).trim()}`;

    const { count, ttlRemaining } = await this.redisService.incrWithTtl(key, windowSeconds);
    const remaining = Math.max(0, max - count);

    if (response?.setHeader) {
      response.setHeader('X-RateLimit-Limit', String(max));
      response.setHeader('X-RateLimit-Remaining', String(remaining));
      response.setHeader('X-RateLimit-Reset', String(ttlRemaining));
    }

    if (count > max) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Rate limit exceeded. Please try again in ${ttlRemaining} seconds.`,
          retryAfterSeconds: ttlRemaining,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
