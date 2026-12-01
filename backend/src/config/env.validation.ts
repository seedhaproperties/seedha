import { Logger } from '@nestjs/common';

const envLogger = new Logger('EnvValidation');

export interface ValidatedEnv extends Record<string, unknown> {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  DATABASE_URL?: string;
  DIRECT_URL?: string;
  JWT_SECRET: string;
  JWT_EXPIRATION: string;
  CORS_ORIGIN: string;
}

const DEFAULT_JWT_FALLBACK = 'seedha_properties_jwt_secret_2026_secure_key';

function isConfigured(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return false;
  return !/YOUR_|xxxxx|placeholder/i.test(trimmed);
}

/**
 * Validates environment configuration loaded by NestJS ConfigModule without logging secrets.
 */
export function validateEnv(config: Record<string, unknown>): ValidatedEnv {
  const rawNodeEnv = String(config.NODE_ENV || process.env.NODE_ENV || 'development')
    .trim()
    .toLowerCase();
  const nodeEnv: 'development' | 'production' | 'test' =
    rawNodeEnv === 'production'
      ? 'production'
      : rawNodeEnv === 'test'
        ? 'test'
        : 'development';

  const rawPort = Number(config.PORT ?? process.env.PORT ?? 4000);
  const port = Number.isFinite(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 4000;

  const databaseUrl = (config.DATABASE_URL ?? process.env.DATABASE_URL) as string | undefined;
  const directUrl = (config.DIRECT_URL ?? process.env.DIRECT_URL) as string | undefined;
  const jwtSecret = String(
    config.JWT_SECRET ?? process.env.JWT_SECRET ?? DEFAULT_JWT_FALLBACK,
  );
  const jwtExpiration = String(
    config.JWT_EXPIRATION ?? process.env.JWT_EXPIRATION ?? '7d',
  );
  const corsOrigin = String(config.CORS_ORIGIN ?? process.env.CORS_ORIGIN ?? '*');
  const socketCorsOrigin = String(
    config.SOCKET_IO_CORS_ORIGIN ?? process.env.SOCKET_IO_CORS_ORIGIN ?? corsOrigin,
  );
  const redisUrl = (config.REDIS_URL ?? process.env.REDIS_URL) as string | undefined;
  const cacheTtlSeconds = Number(config.CACHE_TTL_SECONDS ?? process.env.CACHE_TTL_SECONDS ?? 60);

  if (nodeEnv === 'production') {
    const missingCritical: string[] = [];
    if (!isConfigured(databaseUrl)) missingCritical.push('DATABASE_URL');
    if (!isConfigured(jwtSecret) || jwtSecret === DEFAULT_JWT_FALLBACK) {
      missingCritical.push('JWT_SECRET');
    }
    if (missingCritical.length > 0) {
      throw new Error(
        `Missing required production environment variables: ${missingCritical.join(', ')}`,
      );
    }
  } else if (nodeEnv !== 'test') {
    const missingRecommended: string[] = [];
    if (!isConfigured(databaseUrl)) missingRecommended.push('DATABASE_URL');
    if (!isConfigured(directUrl)) missingRecommended.push('DIRECT_URL');
    if (!isConfigured(config.SMTP_USER) || !isConfigured(config.SMTP_PASS)) {
      missingRecommended.push('SMTP_USER/SMTP_PASS');
    }
    if (!isConfigured(config.GOOGLE_CLIENT_ID)) missingRecommended.push('GOOGLE_CLIENT_ID');
    if (!isConfigured(config.MSG91_AUTH_KEY)) missingRecommended.push('MSG91_AUTH_KEY');
    if (!isConfigured(config.CLOUDINARY_CLOUD_NAME)) {
      missingRecommended.push('CLOUDINARY_CLOUD_NAME');
    }
    if (!isConfigured(config.RAZORPAY_KEY_ID)) missingRecommended.push('RAZORPAY_KEY_ID');

    if (missingRecommended.length > 0) {
      envLogger.warn(
        `Integrations running in simulation/fallback mode (missing/placeholder): ${missingRecommended.join(', ')}`,
      );
    }
  }

  return {
    ...config,
    NODE_ENV: nodeEnv,
    PORT: port,
    DATABASE_URL: databaseUrl,
    DIRECT_URL: directUrl,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRATION: jwtExpiration,
    CORS_ORIGIN: corsOrigin,
    SOCKET_IO_CORS_ORIGIN: socketCorsOrigin,
    REDIS_URL: redisUrl,
    CACHE_TTL_SECONDS: Number.isFinite(cacheTtlSeconds) ? cacheTtlSeconds : 60,
  };
}

/**
 * Checks whether an incoming request origin is permitted by CORS_ORIGIN.
 */
export function resolveCorsOrigin(
  origin: string | undefined,
  configuredOrigin: string | undefined,
): string | boolean {
  const raw = (configuredOrigin || '*').trim();
  if (!raw || raw === '*') {
    return origin || true;
  }
  const allowed = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (!origin || allowed.includes('*') || allowed.includes(origin)) {
    return origin || true;
  }
  return false;
}
