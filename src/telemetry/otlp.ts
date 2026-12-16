export type OtlpAnyValue =
  | { stringValue: string }
  | { intValue: string }
  | { doubleValue: number }
  | { boolValue: boolean };

export interface OtlpKeyValue {
  key: string;
  value: OtlpAnyValue;
}

export interface OtlpSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  name: string;
  /** OpenTelemetry SpanKind: 1 = INTERNAL, 3 = CLIENT */
  kind: 1 | 3;
  startTimeUnixNano: string;
  endTimeUnixNano: string;
  attributes: OtlpKeyValue[];
  status: {
    /** 0 = UNSET, 1 = OK, 2 = ERROR */
    code: 0 | 1 | 2;
    message?: string;
  };
}

export interface OtlpExportTraceServiceRequest {
  resourceSpans: [
    {
      resource: {
        attributes: OtlpKeyValue[];
      };
      scopeSpans: [
        {
          scope: {
            name: string;
            version: string;
          };
          spans: OtlpSpan[];
        },
      ];
    },
  ];
}

export interface SpanSummary {
  traceId: string;
  spanId: string;
  name: string;
  kind: 1 | 3;
  startMs: number;
  durationMs: number;
  statusCode: 0 | 1 | 2;
  category: 'llm' | 'sim';
  model?: string;
  endpoint?: string;
  inputTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  costUsd: number;
  fallback: boolean;
  reason?: string;
  sessionId?: string;
  year?: number;
  promptPreview?: string;
  responsePreview?: string;
  attributes: Record<string, string | number | boolean>;
}

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteCount; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateTraceId(): string {
  return randomHex(16);
}

export function generateSpanId(): string {
  return randomHex(8);
}

export function toUnixNanoString(ms: number): string {
  return (BigInt(Math.max(0, Math.round(ms))) * 1_000_000n).toString();
}

export function attr(key: string, value: string | number | boolean): OtlpKeyValue {
  if (typeof value === 'boolean') {
    return { key, value: { boolValue: value } };
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return { key, value: { intValue: String(value) } };
    }
    return { key, value: { doubleValue: value } };
  }
  return { key, value: { stringValue: value } };
}

export function buildOtlpTraceRequest(
  spans: OtlpSpan[],
  serviceVersion = '0.1.0',
): OtlpExportTraceServiceRequest {
  return {
    resourceSpans: [
      {
        resource: {
          attributes: [
            attr('service.name', 'the-public-city'),
            attr('service.version', serviceVersion),
            attr('telemetry.sdk.name', 'the-public-city-otlp'),
            attr('telemetry.sdk.language', 'nodejs'),
          ],
        },
        scopeSpans: [
          {
            scope: {
              name: 'the-public-city.instrumentation',
              version: serviceVersion,
            },
            spans,
          },
        ],
      },
    ],
  };
}

function unwrapOtlpValue(val: OtlpAnyValue): string | number | boolean {
  if ('stringValue' in val) return val.stringValue;
  if ('intValue' in val) return Number(val.intValue);
  if ('doubleValue' in val) return val.doubleValue;
  return val.boolValue;
}

export function parseSpanSummary(span: OtlpSpan): SpanSummary {
  const attributes: Record<string, string | number | boolean> = {};
  for (const kv of span.attributes ?? []) {
    attributes[kv.key] = unwrapOtlpValue(kv.value);
  }

  const startMs = Math.round(Number(BigInt(span.startTimeUnixNano) / 1_000_000n));
  const endMs = Math.round(Number(BigInt(span.endTimeUnixNano) / 1_000_000n));
  const durationMs = Math.max(0, endMs - startMs);

  const hasGenAi =
    typeof attributes['gen_ai.operation.name'] === 'string' ||
    typeof attributes['gen_ai.request.model'] === 'string';

  return {
    traceId: span.traceId,
    spanId: span.spanId,
    name: span.name,
    kind: span.kind,
    startMs,
    durationMs,
    statusCode: span.status?.code ?? 0,
    category: hasGenAi ? 'llm' : 'sim',
    model:
      typeof attributes['gen_ai.request.model'] === 'string'
        ? attributes['gen_ai.request.model']
        : undefined,
    endpoint:
      typeof attributes['philly.llm.endpoint'] === 'string'
        ? attributes['philly.llm.endpoint']
        : undefined,
    inputTokens:
      typeof attributes['gen_ai.usage.input_tokens'] === 'number'
        ? attributes['gen_ai.usage.input_tokens']
        : 0,
    outputTokens:
      typeof attributes['gen_ai.usage.output_tokens'] === 'number'
        ? attributes['gen_ai.usage.output_tokens']
        : 0,
    thoughtTokens:
      typeof attributes['gen_ai.usage.thought_tokens'] === 'number'
        ? attributes['gen_ai.usage.thought_tokens']
        : 0,
    costUsd:
      typeof attributes['philly.llm.cost_usd'] === 'number'
        ? attributes['philly.llm.cost_usd']
        : 0,
    fallback: attributes['philly.llm.fallback'] === true,
    reason:
      typeof attributes['philly.llm.reason'] === 'string'
        ? attributes['philly.llm.reason']
        : undefined,
    sessionId:
      typeof attributes['philly.session.id'] === 'string'
        ? attributes['philly.session.id']
        : undefined,
    year:
      typeof attributes['philly.sim.year'] === 'number'
        ? attributes['philly.sim.year']
        : undefined,
    promptPreview:
      typeof attributes['gen_ai.input.messages'] === 'string'
        ? attributes['gen_ai.input.messages']
        : undefined,
    responsePreview:
      typeof attributes['gen_ai.output.messages'] === 'string'
        ? attributes['gen_ai.output.messages']
        : undefined,
    attributes,
  };
}
