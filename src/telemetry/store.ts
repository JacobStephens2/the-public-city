import fs from 'node:fs';
import path from 'node:path';
import {
  attr,
  buildOtlpTraceRequest,
  generateSpanId,
  generateTraceId,
  parseSpanSummary,
  toUnixNanoString,
  type OtlpExportTraceServiceRequest,
  type OtlpSpan,
  type SpanSummary,
} from './otlp';
import {
  DEFAULT_ASSET_LEDGER,
  DEFAULT_MODEL_PRICING,
  resolveModelRate,
  type AssetCostEntry,
  type ModelRate,
} from './pricing';

export type GameActivityType =
  | 'session_start'
  | 'steward_action'
  | 'turn_advance'
  | 'inflection_choice'
  | 'lens_change'
  | 'guide_chat'
  | 'era_complete'
  | 'failure'
  | 'reset';

export interface GameActivityEvent {
  sessionId: string;
  timestampMs?: number;
  type: GameActivityType;
  year: number;
  turn: number;
  archetype?: string;
  meanFlourishing?: number;
  equityFloor?: number;
  solidarityIndex?: number;
  treasury?: number;
  politicalCapital?: number;
  districtId?: string;
  lens?: string;
  actionSummary?: string;
  inflectionId?: string;
  choiceTitle?: string;
  prompt?: string;
  reply?: string;
  note?: string;
}

export interface StoredGameActivityEvent extends GameActivityEvent {
  timestampMs: number;
}

export interface TelemetryConfig {
  capturePrompts: boolean;
  pricingOverrides: Record<string, Partial<ModelRate>>;
}

export interface SessionSummary {
  sessionId: string;
  startedMs: number;
  lastActivityMs: number;
  eventCount: number;
  maxYear: number;
  maxTurn: number;
  latestArchetype: string;
  latestFlourishing?: number;
  latestEquityFloor?: number;
  actionCount: number;
  chatCount: number;
  llmCalls: number;
  llmSpendUsd: number;
}

export interface AdminSnapshot {
  telemetryDir: string;
  otlpEndpointConfigured: boolean;
  config: TelemetryConfig;
  effectivePricing: Record<string, ModelRate>;
  assetLedger: AssetCostEntry[];
  assetSpendTotalUsd: number;
  runtimeStats: {
    totalSpans: number;
    llmCalls: number;
    simEvents: number;
    fallbackCalls: number;
    totalSpendUsd: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalThoughtTokens: number;
    avgLatencyMs: number;
    byModel: {
      model: string;
      calls: number;
      fallbacks: number;
      inputTokens: number;
      outputTokens: number;
      thoughtTokens: number;
      spendUsd: number;
      avgLatencyMs: number;
    }[];
    byEndpoint: {
      endpoint: string;
      calls: number;
      fallbacks: number;
      spendUsd: number;
      avgLatencyMs: number;
    }[];
  };
  recentSpans: SpanSummary[];
  sessions: SessionSummary[];
}

const DEFAULT_CONFIG: TelemetryConfig = {
  capturePrompts: true,
  pricingOverrides: {},
};

export function getTelemetryDir(): string {
  const configured = process.env.TELEMETRY_DIR?.trim();
  return configured
    ? path.resolve(configured)
    : path.resolve(process.cwd(), 'telemetry');
}

function getPaths() {
  const dir = getTelemetryDir();
  return {
    dir,
    sessionsDir: path.join(dir, 'sessions'),
    tracesFile: path.join(dir, 'traces.otlp.jsonl'),
    configFile: path.join(dir, 'config.json'),
  };
}

function ensureDirs(): ReturnType<typeof getPaths> {
  const paths = getPaths();
  fs.mkdirSync(paths.dir, { recursive: true });
  fs.mkdirSync(paths.sessionsDir, { recursive: true });
  return paths;
}

export function sanitizeSessionId(raw: string | undefined): string {
  const cleaned = (raw ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned.length >= 4 ? cleaned : 'default-session';
}

export function getTelemetryConfig(): TelemetryConfig {
  const { configFile } = getPaths();
  try {
    if (!fs.existsSync(configFile)) return { ...DEFAULT_CONFIG, pricingOverrides: {} };
    const parsed = JSON.parse(fs.readFileSync(configFile, 'utf8')) as Partial<TelemetryConfig>;
    return {
      capturePrompts:
        typeof parsed.capturePrompts === 'boolean'
          ? parsed.capturePrompts
          : DEFAULT_CONFIG.capturePrompts,
      pricingOverrides:
        parsed.pricingOverrides && typeof parsed.pricingOverrides === 'object'
          ? parsed.pricingOverrides
          : {},
    };
  } catch {
    return { ...DEFAULT_CONFIG, pricingOverrides: {} };
  }
}

export function updateTelemetryConfig(
  patch: Partial<TelemetryConfig>,
): TelemetryConfig {
  const paths = ensureDirs();
  const current = getTelemetryConfig();
  const next: TelemetryConfig = {
    capturePrompts:
      typeof patch.capturePrompts === 'boolean'
        ? patch.capturePrompts
        : current.capturePrompts,
    pricingOverrides:
      patch.pricingOverrides !== undefined
        ? patch.pricingOverrides
        : current.pricingOverrides,
  };
  fs.writeFileSync(paths.configFile, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

let dailySpendCache: { dir: string; utcDay: string; usd: number } | null = null;

function utcDayBounds(nowMs: number): {
  utcDay: string;
  startMs: number;
  endMs: number;
} {
  const d = new Date(nowMs);
  const startMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return {
    utcDay: d.toISOString().slice(0, 10),
    startMs,
    endMs: startMs + 86_400_000,
  };
}

export function getTodayLlmSpendUsd(nowMs = Date.now()): number {
  const { dir } = getPaths();
  const { utcDay, startMs, endMs } = utcDayBounds(nowMs);
  if (
    dailySpendCache &&
    dailySpendCache.dir === dir &&
    dailySpendCache.utcDay === utcDay
  ) {
    return dailySpendCache.usd;
  }

  let sum = 0;
  for (const span of readAllSpans()) {
    const summary = parseSpanSummary(span);
    if (
      summary.category === 'llm' &&
      summary.startMs >= startMs &&
      summary.startMs < endMs &&
      summary.costUsd > 0
    ) {
      sum += summary.costUsd;
    }
  }
  const rounded = Math.round(sum * 1_000_000) / 1_000_000;
  dailySpendCache = { dir, utcDay, usd: rounded };
  return rounded;
}

function forwardOtlpAsync(payload: OtlpExportTraceServiceRequest): void {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();
  if (!endpoint) return;
  const targetUrl = endpoint.endsWith('/v1/traces')
    ? endpoint
    : `${endpoint.replace(/\/$/, '')}/v1/traces`;
  try {
    void fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});
  } catch {
    // Never let collector errors interrupt gameplay or server requests
  }
}

export function recordOtlpSpan(span: OtlpSpan): void {
  const { dir, tracesFile } = ensureDirs();
  const reqPayload = buildOtlpTraceRequest([span]);
  fs.appendFileSync(tracesFile, `${JSON.stringify(reqPayload)}\n`, 'utf8');
  const { utcDay, startMs, endMs } = utcDayBounds(Date.now());
  if (
    dailySpendCache &&
    dailySpendCache.dir === dir &&
    dailySpendCache.utcDay === utcDay
  ) {
    const summary = parseSpanSummary(span);
    if (
      summary.category === 'llm' &&
      summary.costUsd > 0 &&
      summary.startMs >= startMs &&
      summary.startMs < endMs
    ) {
      dailySpendCache = {
        dir,
        utcDay,
        usd:
          Math.round((dailySpendCache.usd + summary.costUsd) * 1_000_000) /
          1_000_000,
      };
    }
  }
  forwardOtlpAsync(reqPayload);
}

export function recordGameEvent(rawEvent: GameActivityEvent): StoredGameActivityEvent {
  const paths = ensureDirs();
  const sessionId = sanitizeSessionId(rawEvent.sessionId);
  const timestampMs =
    typeof rawEvent.timestampMs === 'number' && Number.isFinite(rawEvent.timestampMs)
      ? Math.round(rawEvent.timestampMs)
      : Date.now();

  const stored: StoredGameActivityEvent = {
    ...rawEvent,
    sessionId,
    timestampMs,
  };

  const sessionFile = path.join(paths.sessionsDir, `${sessionId}.jsonl`);
  fs.appendFileSync(sessionFile, `${JSON.stringify(stored)}\n`, 'utf8');

  const attrs = [
    attr('philly.session.id', sessionId),
    attr('philly.sim.event_type', stored.type),
    attr('philly.sim.year', stored.year),
    attr('philly.sim.turn', stored.turn),
  ];
  if (stored.archetype) attrs.push(attr('philly.sim.archetype', stored.archetype));
  if (typeof stored.meanFlourishing === 'number') {
    attrs.push(attr('philly.sim.mean_flourishing', stored.meanFlourishing));
  }
  if (typeof stored.equityFloor === 'number') {
    attrs.push(attr('philly.sim.equity_floor', stored.equityFloor));
  }
  if (typeof stored.solidarityIndex === 'number') {
    attrs.push(attr('philly.sim.solidarity_index', stored.solidarityIndex));
  }
  if (typeof stored.treasury === 'number') {
    attrs.push(attr('philly.sim.treasury', stored.treasury));
  }
  if (stored.districtId) attrs.push(attr('philly.sim.district', stored.districtId));
  if (stored.lens) attrs.push(attr('philly.sim.lens', stored.lens));
  if (stored.actionSummary) attrs.push(attr('philly.sim.action', stored.actionSummary));
  if (stored.inflectionId) attrs.push(attr('philly.sim.inflection_id', stored.inflectionId));
  if (stored.choiceTitle) attrs.push(attr('philly.sim.choice_title', stored.choiceTitle));
  if (stored.note) attrs.push(attr('philly.sim.note', stored.note.slice(0, 500)));

  const nano = toUnixNanoString(timestampMs);
  recordOtlpSpan({
    traceId: generateTraceId(),
    spanId: generateSpanId(),
    name: `philly.sim.${stored.type}`,
    kind: 1,
    startTimeUnixNano: nano,
    endTimeUnixNano: nano,
    attributes: attrs,
    status: { code: 1 },
  });

  return stored;
}

function readAllSpans(): OtlpSpan[] {
  const { tracesFile } = getPaths();
  if (!fs.existsSync(tracesFile)) return [];
  const raw = fs.readFileSync(tracesFile, 'utf8');
  const spans: OtlpSpan[] = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as OtlpExportTraceServiceRequest;
      for (const rs of parsed.resourceSpans ?? []) {
        for (const ss of rs.scopeSpans ?? []) {
          for (const sp of ss.spans ?? []) {
            spans.push(sp);
          }
        }
      }
    } catch {
      // Skip malformed line
    }
  }
  return spans;
}

export function buildMergedOtlpExport(): OtlpExportTraceServiceRequest {
  return buildOtlpTraceRequest(readAllSpans());
}

export function getSessionEvents(sessionId: string): StoredGameActivityEvent[] {
  const { sessionsDir } = getPaths();
  const safeId = sanitizeSessionId(sessionId);
  const file = path.join(sessionsDir, `${safeId}.jsonl`);
  if (!fs.existsSync(file)) return [];
  const events: StoredGameActivityEvent[] = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      events.push(JSON.parse(trimmed) as StoredGameActivityEvent);
    } catch {
      // Ignore corrupt line
    }
  }
  return events.sort((a, b) => a.timestampMs - b.timestampMs);
}

export function readAllSessionLogsJsonl(): string {
  const { sessionsDir } = getPaths();
  if (!fs.existsSync(sessionsDir)) return '';
  const files = fs
    .readdirSync(sessionsDir)
    .filter((f) => f.endsWith('.jsonl'))
    .sort();
  return files
    .map((f) => fs.readFileSync(path.join(sessionsDir, f), 'utf8').trim())
    .filter(Boolean)
    .join('\n')
    .concat(files.length > 0 ? '\n' : '');
}

export function getAdminSnapshot(spanLimit = 250): AdminSnapshot {
  const { dir, sessionsDir } = getPaths();
  const config = getTelemetryConfig();
  const effectivePricing: Record<string, ModelRate> = {};
  const allModelKeys = new Set([
    ...Object.keys(DEFAULT_MODEL_PRICING),
    ...Object.keys(config.pricingOverrides),
  ]);
  for (const k of allModelKeys) {
    effectivePricing[k] = resolveModelRate(k, config.pricingOverrides);
  }

  const summaries = readAllSpans().map(parseSpanSummary);
  const llmSpans = summaries.filter((s) => s.category === 'llm');
  const simSpans = summaries.filter((s) => s.category === 'sim');

  const modelMap = new Map<
    string,
    {
      model: string;
      calls: number;
      fallbacks: number;
      inputTokens: number;
      outputTokens: number;
      thoughtTokens: number;
      spendUsd: number;
      latencySum: number;
    }
  >();

  const endpointMap = new Map<
    string,
    {
      endpoint: string;
      calls: number;
      fallbacks: number;
      spendUsd: number;
      latencySum: number;
    }
  >();

  const llmBySession = new Map<string, { calls: number; spendUsd: number }>();

  let totalSpendUsd = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalThoughtTokens = 0;
  let fallbackCalls = 0;
  let latencySum = 0;

  for (const s of llmSpans) {
    const model = s.model ?? 'unknown';
    const endpoint = s.endpoint ?? s.name;
    totalSpendUsd += s.costUsd;
    totalInputTokens += s.inputTokens;
    totalOutputTokens += s.outputTokens;
    totalThoughtTokens += s.thoughtTokens;
    if (s.fallback) fallbackCalls += 1;
    latencySum += s.durationMs;

    const m = modelMap.get(model) ?? {
      model,
      calls: 0,
      fallbacks: 0,
      inputTokens: 0,
      outputTokens: 0,
      thoughtTokens: 0,
      spendUsd: 0,
      latencySum: 0,
    };
    m.calls += 1;
    if (s.fallback) m.fallbacks += 1;
    m.inputTokens += s.inputTokens;
    m.outputTokens += s.outputTokens;
    m.thoughtTokens += s.thoughtTokens;
    m.spendUsd += s.costUsd;
    m.latencySum += s.durationMs;
    modelMap.set(model, m);

    const e = endpointMap.get(endpoint) ?? {
      endpoint,
      calls: 0,
      fallbacks: 0,
      spendUsd: 0,
      latencySum: 0,
    };
    e.calls += 1;
    if (s.fallback) e.fallbacks += 1;
    e.spendUsd += s.costUsd;
    e.latencySum += s.durationMs;
    endpointMap.set(endpoint, e);

    if (s.sessionId) {
      const ses = llmBySession.get(s.sessionId) ?? { calls: 0, spendUsd: 0 };
      ses.calls += 1;
      ses.spendUsd += s.costUsd;
      llmBySession.set(s.sessionId, ses);
    }
  }

  const sessions: SessionSummary[] = [];
  if (fs.existsSync(sessionsDir)) {
    const files = fs.readdirSync(sessionsDir).filter((f) => f.endsWith('.jsonl'));
    for (const file of files) {
      const id = file.replace(/\.jsonl$/, '');
      const events = getSessionEvents(id);
      if (events.length === 0) continue;
      const first = events[0];
      const last = events[events.length - 1];
      const llmMeta = llmBySession.get(id) ?? { calls: 0, spendUsd: 0 };
      sessions.push({
        sessionId: id,
        startedMs: first.timestampMs,
        lastActivityMs: last.timestampMs,
        eventCount: events.length,
        maxYear: Math.max(...events.map((ev) => ev.year)),
        maxTurn: Math.max(...events.map((ev) => ev.turn)),
        latestArchetype:
          [...events].reverse().find((ev) => ev.archetype)?.archetype ?? 'Early Settlement',
        latestFlourishing: [...events].reverse().find((ev) => typeof ev.meanFlourishing === 'number')
          ?.meanFlourishing,
        latestEquityFloor: [...events].reverse().find((ev) => typeof ev.equityFloor === 'number')
          ?.equityFloor,
        actionCount: events.filter((ev) => ev.type === 'steward_action').length,
        chatCount: events.filter((ev) => ev.type === 'guide_chat').length,
        llmCalls: llmMeta.calls,
        llmSpendUsd: Math.round(llmMeta.spendUsd * 1_000_000) / 1_000_000,
      });
    }
  }

  sessions.sort((a, b) => b.lastActivityMs - a.lastActivityMs);

  const assetSpendTotalUsd =
    Math.round(
      DEFAULT_ASSET_LEDGER.reduce((sum, item) => sum + item.estimatedUsd, 0) * 10_000,
    ) / 10_000;

  return {
    telemetryDir: dir,
    otlpEndpointConfigured: Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim()),
    config,
    effectivePricing,
    assetLedger: DEFAULT_ASSET_LEDGER,
    assetSpendTotalUsd,
    runtimeStats: {
      totalSpans: summaries.length,
      llmCalls: llmSpans.length,
      simEvents: simSpans.length,
      fallbackCalls,
      totalSpendUsd: Math.round(totalSpendUsd * 1_000_000) / 1_000_000,
      totalInputTokens,
      totalOutputTokens,
      totalThoughtTokens,
      avgLatencyMs:
        llmSpans.length > 0 ? Math.round(latencySum / llmSpans.length) : 0,
      byModel: Array.from(modelMap.values())
        .map((m) => ({
          model: m.model,
          calls: m.calls,
          fallbacks: m.fallbacks,
          inputTokens: m.inputTokens,
          outputTokens: m.outputTokens,
          thoughtTokens: m.thoughtTokens,
          spendUsd: Math.round(m.spendUsd * 1_000_000) / 1_000_000,
          avgLatencyMs: Math.round(m.latencySum / Math.max(1, m.calls)),
        }))
        .sort((a, b) => b.spendUsd - a.spendUsd),
      byEndpoint: Array.from(endpointMap.values())
        .map((e) => ({
          endpoint: e.endpoint,
          calls: e.calls,
          fallbacks: e.fallbacks,
          spendUsd: Math.round(e.spendUsd * 1_000_000) / 1_000_000,
          avgLatencyMs: Math.round(e.latencySum / Math.max(1, e.calls)),
        }))
        .sort((a, b) => b.calls - a.calls),
    },
    recentSpans: [...summaries].sort((a, b) => b.startMs - a.startMs).slice(0, spanLimit),
    sessions,
  };
}

export function clearTelemetryData(): void {
  dailySpendCache = null;
  const { tracesFile, sessionsDir } = getPaths();
  if (fs.existsSync(tracesFile)) {
    fs.writeFileSync(tracesFile, '', 'utf8');
  }
  if (fs.existsSync(sessionsDir)) {
    for (const file of fs.readdirSync(sessionsDir)) {
      if (file.endsWith('.jsonl')) {
        fs.unlinkSync(path.join(sessionsDir, file));
      }
    }
  }
}
