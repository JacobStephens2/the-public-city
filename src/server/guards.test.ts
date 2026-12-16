import type { IncomingMessage } from 'node:http';
import { describe, expect, it } from 'vitest';
import {
  createSlidingWindowLimiter,
  getClientIp,
  getDailyBudgetLimitUsd,
  isAdminAuthorized,
  isOriginAllowed,
} from './guards';

function fakeReq(opts: {
  url?: string;
  headers?: Record<string, string | string[] | undefined>;
  remoteAddress?: string;
}): IncomingMessage {
  return {
    url: opts.url ?? '/',
    headers: opts.headers ?? {},
    socket: { remoteAddress: opts.remoteAddress } as IncomingMessage['socket'],
  } as IncomingMessage;
}

describe('getClientIp', () => {
  it('prefers cf-connecting-ip, then x-forwarded-for, then socket remoteAddress', () => {
    expect(
      getClientIp(
        fakeReq({
          headers: {
            'cf-connecting-ip': '203.0.113.10',
            'x-forwarded-for': '198.51.100.1, 10.0.0.1',
          },
          remoteAddress: '127.0.0.1',
        }),
      ),
    ).toBe('203.0.113.10');

    expect(
      getClientIp(
        fakeReq({
          headers: { 'x-forwarded-for': '198.51.100.5, 10.0.0.2' },
          remoteAddress: '127.0.0.1',
        }),
      ),
    ).toBe('198.51.100.5');

    expect(getClientIp(fakeReq({ remoteAddress: '127.0.0.1' }))).toBe(
      '127.0.0.1',
    );
    expect(getClientIp(fakeReq({}))).toBe('unknown');
  });
});

describe('isOriginAllowed', () => {
  it('allows any request when ALLOWED_ORIGINS is unset or blank', () => {
    expect(isOriginAllowed(fakeReq({}), undefined)).toBe(true);
    expect(isOriginAllowed(fakeReq({}), '   ')).toBe(true);
  });

  it('checks exact Origin or Referer origin against allowlist', () => {
    const allow = 'https://publiccity.stephens.page, http://localhost:5173';
    expect(
      isOriginAllowed(
        fakeReq({ headers: { origin: 'https://publiccity.stephens.page' } }),
        allow,
      ),
    ).toBe(true);
    expect(
      isOriginAllowed(
        fakeReq({ headers: { referer: 'https://publiccity.stephens.page/play' } }),
        allow,
      ),
    ).toBe(true);
    expect(
      isOriginAllowed(
        fakeReq({ headers: { origin: 'https://evil.example' } }),
        allow,
      ),
    ).toBe(false);
    expect(isOriginAllowed(fakeReq({}), allow)).toBe(false);
  });
});

describe('isAdminAuthorized', () => {
  it('stays open in dev when ADMIN_TOKEN is unset, but fails closed in production', () => {
    expect(isAdminAuthorized(fakeReq({}), { adminToken: '', nodeEnv: 'development' })).toEqual({
      ok: true,
      authRequired: false,
    });
    expect(isAdminAuthorized(fakeReq({}), { adminToken: '', nodeEnv: 'production' })).toEqual({
      ok: false,
      authRequired: true,
      misconfigured: true,
    });
  });

  it('validates Bearer header and ?token query param when ADMIN_TOKEN is set', () => {
    const opts = { adminToken: 'secret-token-123', nodeEnv: 'production' };
    expect(
      isAdminAuthorized(
        fakeReq({ headers: { authorization: 'Bearer secret-token-123' } }),
        opts,
      ),
    ).toEqual({ ok: true, authRequired: true });

    expect(
      isAdminAuthorized(
        fakeReq({ url: '/api/admin/overview?token=secret-token-123' }),
        opts,
      ),
    ).toEqual({ ok: true, authRequired: true });

    expect(
      isAdminAuthorized(
        fakeReq({ headers: { authorization: 'Bearer wrong' } }),
        opts,
      ),
    ).toEqual({ ok: false, authRequired: true });

    expect(isAdminAuthorized(fakeReq({}), opts)).toEqual({
      ok: false,
      authRequired: true,
    });
  });
});

describe('createSlidingWindowLimiter', () => {
  it('allows up to maxRequests within the window and recovers after window expiry', () => {
    let clock = 100_000;
    const limiter = createSlidingWindowLimiter({
      maxRequests: 2,
      windowMs: 60_000,
      now: () => clock,
    });

    expect(limiter.check('ip-a')).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSec: 0,
    });
    clock += 10_000;
    expect(limiter.check('ip-a')).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSec: 0,
    });
    const blocked = limiter.check('ip-a');
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBe(50);

    // Other IPs are unaffected
    expect(limiter.check('ip-b').allowed).toBe(true);

    // Advance past the first request's window
    clock += 51_000;
    expect(limiter.check('ip-a').allowed).toBe(true);
  });
});

describe('getDailyBudgetLimitUsd', () => {
  it('parses positive numbers and rejects blank/invalid values', () => {
    expect(getDailyBudgetLimitUsd('5.00')).toBe(5);
    expect(getDailyBudgetLimitUsd('0.25')).toBe(0.25);
    expect(getDailyBudgetLimitUsd('')).toBeNull();
    expect(getDailyBudgetLimitUsd('0')).toBeNull();
    expect(getDailyBudgetLimitUsd('-2')).toBeNull();
    expect(getDailyBudgetLimitUsd('abc')).toBeNull();
  });
});
