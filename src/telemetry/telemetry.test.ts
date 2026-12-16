import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  attr,
  buildOtlpTraceRequest,
  generateSpanId,
  generateTraceId,
  parseSpanSummary,
  toUnixNanoString,
} from './otlp';
import { estimateCostUsd } from './pricing';
import {
  buildMergedOtlpExport,
  clearTelemetryData,
  getAdminSnapshot,
  getSessionEvents,
  getTelemetryConfig,
  recordGameEvent,
  recordOtlpSpan,
  updateTelemetryConfig,
} from './store';

describe('Pricing & OTLP Telemetry', () => {
  let tempDir: string;
  const prevDir = process.env.TELEMETRY_DIR;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'public-city-telemetry-'));
    process.env.TELEMETRY_DIR = tempDir;
  });

  afterEach(() => {
    if (prevDir === undefined) {
      delete process.env.TELEMETRY_DIR;
    } else {
      process.env.TELEMETRY_DIR = prevDir;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('computes accurate USD cost for text, thought, cached, and TTS audio models with overrides', () => {
    const costText = estimateCostUsd('gemini-4-hydrogen', {
      inputTokens: 1_000,
      outputTokens: 500,
      thoughtTokens: 100,
    });
    // (1000/1M * 0.30) + (500/1M * 2.50) + (100/1M * 2.50) = 0.0003 + 0.00125 + 0.00025 = 0.0018
    expect(costText).toBeCloseTo(0.0018, 6);

    const costAudio = estimateCostUsd(
      'gemini-3.8-flash-lite-tts',
      { inputTokens: 100, outputTokens: 20_000 },
      undefined,
      true,
    );
    // (100/1M * 0.50) + (20000/1M * 6.00) = 0.00005 + 0.12 = 0.12005
    expect(costAudio).toBeCloseTo(0.12005, 6);

    const overridden = estimateCostUsd(
      'gemini-3.5-flash-lite',
      { inputTokens: 1_000_000, outputTokens: 0 },
      { 'gemini-3.5-flash-lite': { inputPer1M: 0.25 } },
    );
    expect(overridden).toBe(0.25);
  });

  it('serializes standard OTLP/JSON ExportTraceServiceRequest spans cleanly', () => {
    const traceId = generateTraceId();
    const spanId = generateSpanId();
    expect(traceId).toMatch(/^[0-9a-f]{32}$/);
    expect(spanId).toMatch(/^[0-9a-f]{16}$/);

    const req = buildOtlpTraceRequest([
      {
        traceId,
        spanId,
        name: 'chat gemini-4-hydrogen',
        kind: 3,
        startTimeUnixNano: toUnixNanoString(1_700_000_000_000),
        endTimeUnixNano: toUnixNanoString(1_700_000_000_450),
        attributes: [
          attr('gen_ai.operation.name', 'chat'),
          attr('gen_ai.provider.name', 'gcp.gemini'),
          attr('gen_ai.request.model', 'gemini-4-hydrogen'),
          attr('gen_ai.usage.input_tokens', 250),
          attr('gen_ai.usage.output_tokens', 80),
          attr('philly.llm.cost_usd', 0.000275),
          attr('philly.llm.fallback', false),
        ],
        status: { code: 1 },
      },
    ]);

    expect(req.resourceSpans[0].resource.attributes[0]).toEqual({
      key: 'service.name',
      value: { stringValue: 'the-public-city' },
    });
    const span = req.resourceSpans[0].scopeSpans[0].spans[0];
    expect(span.attributes.find((a) => a.key === 'gen_ai.usage.input_tokens')?.value).toEqual({
      intValue: '250',
    });

    const summary = parseSpanSummary(span);
    expect(summary.category).toBe('llm');
    expect(summary.durationMs).toBe(450);
    expect(summary.inputTokens).toBe(250);
    expect(summary.outputTokens).toBe(80);
    expect(summary.costUsd).toBe(0.000275);
    expect(summary.fallback).toBe(false);
  });

  it('persists OTLP traces, session JSONL events, config updates, and clear resets inside TELEMETRY_DIR', () => {
    const startMs = Date.now();
    recordGameEvent({
      sessionId: 'playtest-alpha-1',
      timestampMs: startMs,
      type: 'session_start',
      year: 1682,
      turn: 0,
      archetype: 'Proprietary Settlement',
      meanFlourishing: 64.3,
      equityFloor: 48.6,
    });
    recordGameEvent({
      sessionId: 'playtest-alpha-1',
      timestampMs: startMs + 200,
      type: 'steward_action',
      year: 1682,
      turn: 0,
      districtId: 'kensington',
      actionSummary: 'charter_institution:mutual-aid',
      treasury: 196,
    });

    recordOtlpSpan({
      traceId: generateTraceId(),
      spanId: generateSpanId(),
      name: 'chat gemini-3.5-flash-lite',
      kind: 3,
      startTimeUnixNano: toUnixNanoString(startMs + 300),
      endTimeUnixNano: toUnixNanoString(startMs + 620),
      attributes: [
        attr('gen_ai.operation.name', 'chat'),
        attr('gen_ai.request.model', 'gemini-3.5-flash-lite'),
        attr('philly.llm.endpoint', '/api/llm/voices'),
        attr('philly.session.id', 'playtest-alpha-1'),
        attr('gen_ai.usage.input_tokens', 400),
        attr('gen_ai.usage.output_tokens', 120),
        attr('philly.llm.cost_usd', 0.000088),
        attr('philly.llm.fallback', false),
      ],
      status: { code: 1 },
    });

    updateTelemetryConfig({
      capturePrompts: false,
      pricingOverrides: { 'gemini-4-hydrogen': { inputPer1M: 0.4 } },
    });
    expect(getTelemetryConfig().capturePrompts).toBe(false);

    const snap = getAdminSnapshot();
    expect(snap.telemetryDir).toBe(tempDir);
    expect(snap.runtimeStats.llmCalls).toBe(1);
    expect(snap.runtimeStats.simEvents).toBe(2);
    expect(snap.runtimeStats.totalSpendUsd).toBeCloseTo(0.000088, 6);
    expect(snap.sessions).toHaveLength(1);
    expect(snap.sessions[0].actionCount).toBe(1);
    expect(snap.sessions[0].llmCalls).toBe(1);
    expect(snap.effectivePricing['gemini-4-hydrogen'].inputPer1M).toBe(0.4);

    const events = getSessionEvents('playtest-alpha-1');
    expect(events).toHaveLength(2);
    expect(events[1].actionSummary).toBe('charter_institution:mutual-aid');

    const exported = buildMergedOtlpExport();
    expect(exported.resourceSpans[0].scopeSpans[0].spans).toHaveLength(3);

    clearTelemetryData();
    const afterClear = getAdminSnapshot();
    expect(afterClear.runtimeStats.totalSpans).toBe(0);
    expect(afterClear.sessions).toHaveLength(0);
    expect(afterClear.config.capturePrompts).toBe(false);
  });
});
