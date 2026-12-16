import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';

export interface AdminAuthResult {
  ok: boolean;
  authRequired: boolean;
  misconfigured?: boolean;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export interface SlidingWindowLimiter {
  check: (key: string) => RateLimitDecision;
}

export function getClientIp(req: IncomingMessage): string {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) {
    return cfIp.trim();
  }
  const forwarded = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof firstForwarded === 'string' && firstForwarded.trim()) {
    return firstForwarded.split(',')[0]?.trim() || 'unknown';
  }
  const remote = req.socket?.remoteAddress?.trim();
  return remote || 'unknown';
}

export function isOriginAllowed(
  req: IncomingMessage,
  allowedOriginsRaw = process.env.ALLOWED_ORIGINS,
): boolean {
  const raw = allowedOriginsRaw?.trim();
  if (!raw) return true;

  const allowed = new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  if (allowed.size === 0) return true;

  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string' && originHeader.trim()) {
    return allowed.has(originHeader.trim());
  }

  const refererHeader = req.headers.referer;
  if (typeof refererHeader === 'string' && refererHeader.trim()) {
    try {
      return allowed.has(new URL(refererHeader.trim()).origin);
    } catch {
      return false;
    }
  }

  return false;
}

function timingSafeEquals(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function isAdminAuthorized(
  req: IncomingMessage,
  opts?: { adminToken?: string; nodeEnv?: string },
): AdminAuthResult {
  const required = (opts?.adminToken ?? process.env.ADMIN_TOKEN ?? '').trim();
  const nodeEnv = (opts?.nodeEnv ?? process.env.NODE_ENV ?? '').trim();

  if (!required) {
    if (nodeEnv === 'production') {
      return { ok: false, authRequired: true, misconfigured: true };
    }
    return { ok: true, authRequired: false };
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const candidate = authHeader.slice('Bearer '.length);
    if (timingSafeEquals(candidate, required)) {
      return { ok: true, authRequired: true };
    }
  }

  try {
    const parsedUrl = new URL(req.url ?? '', 'http://localhost');
    const queryToken = parsedUrl.searchParams.get('token');
    if (queryToken !== null && timingSafeEquals(queryToken, required)) {
      return { ok: true, authRequired: true };
    }
  } catch {
    // Ignore malformed URLs
  }

  return { ok: false, authRequired: true };
}

export function createSlidingWindowLimiter(opts: {
  maxRequests: number;
  windowMs: number;
  now?: () => number;
  maxTrackedKeys?: number;
}): SlidingWindowLimiter {
  const nowFn = opts.now ?? Date.now;
  const maxTracked = opts.maxTrackedKeys ?? 2000;
  const hitsByKey = new Map<string, number[]>();

  const pruneStaleKeys = (cutoff: number) => {
    for (const [key, timestamps] of hitsByKey) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        hitsByKey.delete(key);
      } else if (fresh.length !== timestamps.length) {
        hitsByKey.set(key, fresh);
      }
    }
    while (hitsByKey.size > maxTracked) {
      const oldestKey = hitsByKey.keys().next().value;
      if (oldestKey === undefined) break;
      hitsByKey.delete(oldestKey);
    }
  };

  return {
    check(key: string): RateLimitDecision {
      const currentMs = nowFn();
      const cutoff = currentMs - opts.windowMs;
      const existing = hitsByKey.get(key) ?? [];
      const fresh = existing.filter((t) => t > cutoff);

      if (fresh.length >= opts.maxRequests) {
        hitsByKey.set(key, fresh);
        const oldestRelevant = fresh[0] ?? currentMs;
        const retryMs = Math.max(1000, oldestRelevant + opts.windowMs - currentMs);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.ceil(retryMs / 1000),
        };
      }

      fresh.push(currentMs);
      hitsByKey.delete(key);
      hitsByKey.set(key, fresh);
      if (hitsByKey.size > maxTracked) {
        pruneStaleKeys(cutoff);
      }

      return {
        allowed: true,
        remaining: Math.max(0, opts.maxRequests - fresh.length),
        retryAfterSec: 0,
      };
    },
  };
}

export function getDailyBudgetLimitUsd(
  raw = process.env.LLM_DAILY_BUDGET_USD,
): number | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}
