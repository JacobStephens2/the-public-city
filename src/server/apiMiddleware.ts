import type { IncomingMessage, ServerResponse } from 'node:http';
import { createLlmApiMiddleware } from '../llm/serverMiddleware';
import {
  createSlidingWindowLimiter,
  getClientIp,
  isAdminAuthorized,
  isOriginAllowed,
} from './guards';
import {
  buildMergedOtlpExport,
  clearTelemetryData,
  getAdminSnapshot,
  getSessionEvents,
  recordGameEvent,
  readAllSessionLogsJsonl,
  updateTelemetryConfig,
  type GameActivityEvent,
  type TelemetryConfig,
} from '../telemetry/store';

function readJsonBody<T>(req: IncomingMessage, maxBytes = 32 * 1024): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw) as T);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export function createApiMiddleware() {
  const llmMiddleware = createLlmApiMiddleware();
  const telemetryLimiter = createSlidingWindowLimiter({
    maxRequests: 120,
    windowMs: 10 * 60 * 1000,
  });

  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ): Promise<void> => {
    const fullUrl = req.url ?? '';
    const pathname = fullUrl.split('?')[0] ?? '';

    if (pathname.startsWith('/api/llm/')) {
      await llmMiddleware(req, res, next);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/telemetry/event') {
      if (!isOriginAllowed(req)) {
        sendJson(res, 403, { ok: false, error: 'origin_not_allowed' });
        return;
      }
      const limit = telemetryLimiter.check(getClientIp(req));
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        sendJson(res, 429, { ok: false, error: 'rate_limited' });
        return;
      }
      try {
        const body = await readJsonBody<GameActivityEvent>(req, 32 * 1024);
        if (!body || typeof body.type !== 'string' || typeof body.year !== 'number') {
          sendJson(res, 400, { ok: false, error: 'invalid_event' });
          return;
        }
        recordGameEvent(body);
        sendJson(res, 200, { ok: true });
      } catch {
        sendJson(res, 400, { ok: false, error: 'bad_json' });
      }
      return;
    }

    if (pathname.startsWith('/api/admin/')) {
      const auth = isAdminAuthorized(req);
      if (!auth.ok) {
        sendJson(res, 401, {
          error: auth.misconfigured
            ? 'admin_token_required_in_production'
            : 'unauthorized',
          authRequired: true,
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/admin/overview') {
        const snap = getAdminSnapshot();
        sendJson(res, 200, {
          authRequired: auth.authRequired,
          ...snap,
        });
        return;
      }

      if (req.method === 'GET' && pathname.startsWith('/api/admin/sessions/')) {
        const sessionId = decodeURIComponent(
          pathname.slice('/api/admin/sessions/'.length),
        );
        sendJson(res, 200, {
          sessionId,
          events: getSessionEvents(sessionId),
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/admin/export/otlp') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="the-public-city-traces.otlp.json"',
        );
        res.end(JSON.stringify(buildMergedOtlpExport(), null, 2));
        return;
      }

      if (req.method === 'GET' && pathname === '/api/admin/export/sessions') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="the-public-city-sessions.jsonl"',
        );
        res.end(readAllSessionLogsJsonl());
        return;
      }

      if (req.method === 'POST' && pathname === '/api/admin/config') {
        try {
          const body = await readJsonBody<Partial<TelemetryConfig>>(req, 32 * 1024);
          const updated = updateTelemetryConfig(body);
          sendJson(res, 200, { ok: true, config: updated });
        } catch {
          sendJson(res, 400, { ok: false, error: 'invalid_config' });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/admin/clear') {
        clearTelemetryData();
        sendJson(res, 200, { ok: true });
        return;
      }

      sendJson(res, 404, { error: 'not_found' });
      return;
    }

    next();
  };
}
