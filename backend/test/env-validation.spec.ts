import { describe, it, expect } from 'vitest';
import { validateEnv, resolveCorsOrigin } from '../src/config/env.validation.js';

describe('Environment Validation & CORS Configuration', () => {
  it('provides safe defaults in development mode', () => {
    const validated = validateEnv({ NODE_ENV: 'development', PORT: '4000' });
    expect(validated.NODE_ENV).toBe('development');
    expect(validated.PORT).toBe(4000);
    expect(validated.JWT_EXPIRATION).toBe('7d');
    expect(validated.CORS_ORIGIN).toBe('*');
  });

  it('rejects missing critical variables in production mode', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: '',
        JWT_SECRET: '',
      }),
    ).toThrow(/Missing required production environment variables/);
  });

  it('accepts valid critical variables in production mode', () => {
    const validated = validateEnv({
      NODE_ENV: 'production',
      PORT: '4000',
      DATABASE_URL: 'postgresql://user:pass@db.example.com:6543/postgres',
      JWT_SECRET: 'custom_prod_jwt_secret_12345',
    });
    expect(validated.NODE_ENV).toBe('production');
    expect(validated.PORT).toBe(4000);
  });

  it('resolves wildcard and explicit CORS origins accurately', () => {
    expect(resolveCorsOrigin('https://admin.seedhaproperties.com', '*')).toBe(
      'https://admin.seedhaproperties.com',
    );
    expect(
      resolveCorsOrigin(
        'https://admin.seedhaproperties.com',
        'https://app.seedhaproperties.com, https://admin.seedhaproperties.com',
      ),
    ).toBe('https://admin.seedhaproperties.com');
    expect(
      resolveCorsOrigin('https://evil.example.com', 'https://admin.seedhaproperties.com'),
    ).toBe(false);
  });
});
