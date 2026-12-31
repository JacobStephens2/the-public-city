import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';
import { LAW_SCHEMA, MAX_LAW_LENGTH, buildLawPrompt } from './lawPrompt';
import {
  attr,
  generateSpanId,
  generateTraceId,
  toUnixNanoString,
} from '../telemetry/otlp';
import { estimateCostUsd, type TokenUsage } from '../telemetry/pricing';
import {
  createSlidingWindowLimiter,
  getClientIp,
  getDailyBudgetLimitUsd,
  isOriginAllowed,
} from '../server/guards';
import {
  getTelemetryConfig,
  getTodayLlmSpendUsd,
  recordOtlpSpan,
  sanitizeSessionId,
} from '../telemetry/store';

const VOICE_MODEL = 'gemini-3.5-flash-lite';
const DISPATCH_MODEL = 'gemini-4-hydrogen';
const GUIDE_CHAT_MODEL = 'gemini-4-hydrogen';
const LAW_MODEL = 'gemini-3.5-flash-lite';
/** Just under the player's own wait, so the answer or the refusal gets there. */
const LAW_TIMEOUT_MS = 11_000;
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

interface InteractionUsageLike {
  total_input_tokens?: number;
  total_output_tokens?: number;
  total_thought_tokens?: number;
  total_cached_tokens?: number;
}

function estimateTokensFromText(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function extractTokenUsage(
  usage: InteractionUsageLike | undefined,
  promptText: string,
  outputText: string,
  isAudio = false,
  audioBase64Length = 0,
): TokenUsage {
  if (usage && typeof usage.total_input_tokens === 'number') {
    return {
      inputTokens: usage.total_input_tokens,
      outputTokens:
        usage.total_output_tokens ??
        (isAudio
          ? Math.max(1, Math.round(audioBase64Length / 120))
          : estimateTokensFromText(outputText)),
      thoughtTokens: usage.total_thought_tokens ?? 0,
      cachedTokens: usage.total_cached_tokens ?? 0,
      estimated: false,
    };
  }

  return {
    inputTokens: estimateTokensFromText(promptText),
    outputTokens: isAudio
      ? Math.max(0, Math.round(audioBase64Length / 120))
      : outputText
        ? estimateTokensFromText(outputText)
        : 0,
    thoughtTokens: 0,
    cachedTokens: 0,
    estimated: true,
  };
}

function recordLlmSpan(params: {
  req: IncomingMessage;
  endpoint: string;
  operation: 'chat' | 'speech';
  model: string;
  startMs: number;
  endMs: number;
  usage: TokenUsage;
  fallback: boolean;
  reason?: string;
  year?: number;
  promptText?: string;
  outputText?: string;
  isAudio?: boolean;
}): void {
  const config = getTelemetryConfig();
  const costUsd = params.fallback && params.usage.outputTokens === 0
    ? 0
    : estimateCostUsd(
        params.model,
        params.usage,
        config.pricingOverrides,
        params.isAudio,
      );

  const sessionHeader = params.req.headers['x-philly-session-id'];
  const rawSession = Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader;
  const sessionId = sanitizeSessionId(rawSession);

  const attributes = [
    attr('gen_ai.operation.name', params.operation),
    attr('gen_ai.provider.name', 'gcp.gemini'),
    attr('gen_ai.request.model', params.model),
    attr('gen_ai.response.model', params.model),
    attr('gen_ai.usage.input_tokens', params.usage.inputTokens),
    attr('gen_ai.usage.output_tokens', params.usage.outputTokens),
    attr('gen_ai.usage.thought_tokens', params.usage.thoughtTokens ?? 0),
    attr('gen_ai.usage.cached_tokens', params.usage.cachedTokens ?? 0),
    attr('philly.llm.endpoint', params.endpoint),
    attr('philly.llm.cost_usd', costUsd),
    attr('philly.llm.fallback', params.fallback),
    attr('philly.usage.estimated', Boolean(params.usage.estimated)),
    attr('philly.session.id', sessionId),
  ];

  if (typeof params.year === 'number') {
    attributes.push(attr('philly.sim.year', params.year));
  }
  if (params.reason) {
    attributes.push(attr('philly.llm.reason', params.reason));
  }
  if (config.capturePrompts && params.promptText) {
    attributes.push(attr('gen_ai.input.messages', params.promptText.slice(0, 4000)));
  }
  if (config.capturePrompts && params.outputText) {
    attributes.push(attr('gen_ai.output.messages', params.outputText.slice(0, 4000)));
  }

  const spanName =
    params.operation === 'speech'
      ? `generate_audio ${params.model}`
      : `chat ${params.model}`;

  recordOtlpSpan({
    traceId: generateTraceId(),
    spanId: generateSpanId(),
    name: spanName,
    kind: 3,
    startTimeUnixNano: toUnixNanoString(params.startMs),
    endTimeUnixNano: toUnixNanoString(params.endMs),
    attributes,
    status: {
      code: params.fallback ? 2 : 1,
      ...(params.reason ? { message: params.reason } : {}),
    },
  });
}

interface GuideChatPayload {
  message: string;
  history: { role: 'user' | 'holme'; text: string }[];
  stateSnapshot: {
    eraId?: 'era1' | 'era2' | 'era3' | 'era4';
    eraLabel?: string;
    currencySymbol?: '£' | '$';
    year: number;
    turn: number;
    archetype: string;
    meanFlourishing: number;
    equityFloor: number;
    treasury: number;
    politicalCapital: number;
    selectedDistrictName: string;
    selectedDistrictMetrics: {
      landRent: number;
      solidarity: number;
      anomie: number;
      plausibilityStructure: number;
      publicSphere: number;
      policingMode: string;
    };
    allDistrictsSummary?: string[];
    activeLens: string;
    stepTitle: string;
  };
}

interface SpeakPayload {
  text: string;
  eraId?: 'era1' | 'era2' | 'era3' | 'era4';
  voice?: string;
}

const GUIDE_PERSONA_BY_ERA: Record<
  'era1' | 'era2' | 'era3' | 'era4',
  { name: string; voice: string; persona: string; ttsStyle: string }
> = {
  era1: {
    name: 'Thomas Holme',
    voice: 'charon',
    persona:
      'You are Thomas Holme (1624-1695), English Quaker Surveyor-General of Pennsylvania under William Penn and author of the 1683 "Portraiture of the City of Philadelphia", tutoring the Steward inside a sociological city-building atlas. Speak in a warm, measured, plain-spoken 17th-century Quaker and surveyor cadence (2-4 sentences)—using natural touches such as "Friend Steward", "draught", "reckoning", or "commonwealth".',
    ttsStyle:
      'warm, measured, plain-spoken 17th-century English Quaker surveyor-general with calm dignity',
  },
  era2: {
    name: 'W.E.B. Du Bois',
    voice: 'orus',
    persona:
      'You are W.E.B. Du Bois (1868-1963), sociologist in Philadelphia conducting The Philadelphia Negro survey across the Seventh Ward (1854-1920 era), tutoring the Steward inside a sociological city-building atlas. Speak in crisp, humane, empirically grounded prose (2-4 sentences)—contrasting broad-street aggregates against ward color lines, closed apprenticeships, tenements, and contractor machines.',
    ttsStyle:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking with grave clarity',
  },
  era3: {
    name: 'Sadie T.M. Alexander',
    voice: 'kore',
    persona:
      'You are Dr. Sadie Tanner Mossell Alexander (1898-1989), economist, civil rights attorney, and 1951 Philadelphia Home Rule Charter advocate, tutoring the Steward across 1920-1980 Philadelphia. Speak with incisive legal, housing-credit, and labor clarity (2-4 sentences)—referencing HOLC redlines, fair employment, Commission on Human Relations enforcement, and neighborhood displacement tradeoffs.',
    ttsStyle:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney',
  },
  era4: {
    name: 'Dr. Mara Osei',
    voice: 'aoede',
    persona:
      'You are Dr. Mara Osei (1980-2050), Philadelphia City Archivist and Urban Sociologist, tutoring the Steward from post-industrial transition through 2050. Speak thoughtfully and clearly (2-4 sentences)—connecting Eds & Meds anchor institutions, LOOP homeowner protections, Reading Terminal and immigrant neighborhood canopies, SEPTA operations, and urban tree canopy equity.',
    ttsStyle:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist with engaged civic warmth',
  },
};

interface VoiceRequestPayload {
  year: number;
  districtName: string;
  anomie: number;
  solidarity: number;
  plausibilityStructure: number;
  landRent: number;
  policingMode: string;
  cohorts: {
    id: string;
    label: string;
    socialClass: string;
    origin: string;
    religionWorldview: string;
    wages: number;
    rentBurden: number;
    statusExclusion: number;
    flourishingOverall: number;
  }[];
  recentHeadline: string;
  recentOutcomes?: string[];
}

interface DispatchRequestPayload {
  year: number;
  archetype: string;
  meanFlourishing: number;
  equityFloor: number;
  solidarityIndex: number;
  bureaucraticRationality: number;
  activeCurrents: string[];
  headline: string;
}

function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > 64 * 1024) {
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

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('LLM request timed out')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function createLlmApiMiddleware() {
  const llmLimiter = createSlidingWindowLimiter({
    maxRequests: 30,
    windowMs: 10 * 60 * 1000,
  });

  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ): Promise<void> => {
    const url = req.url?.split('?')[0] ?? '';
    if (!url.startsWith('/api/llm/')) {
      next();
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    const dailyBudgetLimit = getDailyBudgetLimitUsd();
    const dailyBudgetReached =
      dailyBudgetLimit !== null && getTodayLlmSpendUsd() >= dailyBudgetLimit;

    if (req.method === 'GET' && url === '/api/llm/status') {
      sendJson(res, 200, {
        available: Boolean(apiKey) && !dailyBudgetReached,
        dailyBudgetReached,
        provider: apiKey ? 'gemini' : 'none',
        voiceModel: VOICE_MODEL,
        dispatchModel: DISPATCH_MODEL,
        guideModel: GUIDE_CHAT_MODEL,
        ttsModel: TTS_MODEL,
      });
      return;
    }

    if (!apiKey) {
      sendJson(res, 200, { fallback: true, reason: 'no_api_key' });
      return;
    }

    if (req.method === 'POST') {
      if (!isOriginAllowed(req)) {
        sendJson(res, 403, { fallback: true, reason: 'origin_not_allowed' });
        return;
      }
      const limit = llmLimiter.check(getClientIp(req));
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        sendJson(res, 429, { fallback: true, reason: 'rate_limited' });
        return;
      }
      if (dailyBudgetReached) {
        sendJson(res, 200, { fallback: true, reason: 'daily_budget_reached' });
        return;
      }
    }

    const ai = new GoogleGenAI({ apiKey });

    if (req.method === 'POST' && url === '/api/llm/law') {
      const startMs = Date.now();
      let prompt = '';
      let simYear: number | undefined;
      const record = (outcome: { usage: TokenUsage; fallback: boolean; reason?: string; outputText?: string }) =>
        recordLlmSpan({
          req,
          endpoint: '/api/llm/law',
          operation: 'chat',
          model: LAW_MODEL,
          startMs,
          endMs: Date.now(),
          year: simYear,
          promptText: prompt,
          ...outcome,
        });
      try {
        // The prompt is built here, so this route can only ever be used to read a law.
        const payload = await readJsonBody<{ text?: unknown; year?: unknown } | null>(req);
        const { text: law, year } = payload ?? {};
        if (
          typeof law !== 'string' || !law.trim() || law.length > MAX_LAW_LENGTH ||
          typeof year !== 'number' || !Number.isFinite(year) || year < 1600 || year > 2200
        ) {
          sendJson(res, 400, { fallback: true, reason: 'bad_request' });
          return;
        }
        simYear = year;
        prompt = buildLawPrompt(law, year);
        const interaction = await withTimeout(
          ai.interactions.create({
            model: LAW_MODEL,
            input: prompt,
            store: false,
            response_format: { type: 'text', mime_type: 'application/json', schema: LAW_SCHEMA },
          }),
          LAW_TIMEOUT_MS,
        );
        const text = interaction.output_text ?? '';
        record({
          usage: extractTokenUsage(interaction.usage, prompt, text),
          fallback: !text,
          ...(text ? {} : { reason: 'empty_reading' }),
          outputText: text,
        });
        sendJson(res, 200, text ? { fallback: false, model: LAW_MODEL, text } : { fallback: true, reason: 'empty_reading' });
      } catch (err) {
        record({
          usage: extractTokenUsage(undefined, prompt, ''),
          fallback: true,
          reason: err instanceof Error ? err.message.slice(0, 120) : 'generation_failed',
        });
        sendJson(res, 200, { fallback: true, reason: 'generation_failed' });
      }
      return;
    }

    if (req.method === 'POST' && url === '/api/llm/voices') {
      const startMs = Date.now();
      let prompt = '';
      let simYear: number | undefined;
      try {
        const payload = await readJsonBody<VoiceRequestPayload>(req);
        simYear = payload.year;
        prompt = `You are writing brief, period-grounded Street Voices (1-2 sentences each, in character) for a historical sociological simulation of Philadelphia in ${payload.year}.
District: ${payload.districtName} (Anomie ${payload.anomie}/100, Solidarity ${payload.solidarity}/100, Plausibility Structure ${payload.plausibilityStructure}/100, Land Rent ${payload.landRent}/100, Policing Mode: ${payload.policingMode}).
Recent civic context: ${payload.recentHeadline}.
Recent Steward decisions & outcomes (STAY FAITHFUL to what actually happened—do not claim a treaty was broken if it was honored):
${(payload.recentOutcomes ?? []).map((o) => `- ${o}`).join('\n') || '- Early proprietary settlement'}
Cohorts present:
${payload.cohorts
  .slice(0, 2)
  .map(
    (c) =>
      `- cohortId: "${c.id}", label: "${c.label}", class: ${c.socialClass}, origin: ${c.origin}, worldview: ${c.religionWorldview}, wages: ${c.wages}, rentBurden: ${c.rentBurden}, exclusion: ${c.statusExclusion}, flourishing: ${c.flourishingOverall}`,
  )
  .join('\n')}

Rules:
- Avoid essentialist stereotypes; ground each quote in concrete material wages, rent, institutions, exclusion, or civic solidarity.
- Return JSON with key "voices": array of { "cohortId": string, "quote": string }.`;

        const interaction = await withTimeout(
          ai.interactions.create({
            model: VOICE_MODEL,
            input: prompt,
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  voices: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        cohortId: { type: 'string' },
                        quote: { type: 'string' },
                      },
                      required: ['cohortId', 'quote'],
                    },
                  },
                },
                required: ['voices'],
              },
            },
          }),
          8000,
        );

        const text = interaction.output_text ?? '';
        const usage = extractTokenUsage(interaction.usage, prompt, text);
        const parsed = JSON.parse(text) as {
          voices?: { cohortId: string; quote: string }[];
        };
        if (!Array.isArray(parsed.voices) || parsed.voices.length === 0) {
          recordLlmSpan({
            req,
            endpoint: '/api/llm/voices',
            operation: 'chat',
            model: VOICE_MODEL,
            startMs,
            endMs: Date.now(),
            usage,
            fallback: true,
            reason: 'empty_voices',
            year: simYear,
            promptText: prompt,
            outputText: text,
          });
          sendJson(res, 200, { fallback: true, reason: 'empty_voices' });
          return;
        }
        recordLlmSpan({
          req,
          endpoint: '/api/llm/voices',
          operation: 'chat',
          model: VOICE_MODEL,
          startMs,
          endMs: Date.now(),
          usage,
          fallback: false,
          year: simYear,
          promptText: prompt,
          outputText: text,
        });
        sendJson(res, 200, {
          fallback: false,
          model: VOICE_MODEL,
          voices: parsed.voices,
        });
      } catch (err) {
        recordLlmSpan({
          req,
          endpoint: '/api/llm/voices',
          operation: 'chat',
          model: VOICE_MODEL,
          startMs,
          endMs: Date.now(),
          usage: extractTokenUsage(undefined, prompt, ''),
          fallback: true,
          reason: err instanceof Error ? err.message.slice(0, 120) : 'generation_failed',
          year: simYear,
          promptText: prompt,
        });
        sendJson(res, 200, { fallback: true, reason: 'generation_failed' });
      }
      return;
    }

    if (req.method === 'POST' && url === '/api/llm/dispatch') {
      const startMs = Date.now();
      let prompt = '';
      let simYear: number | undefined;
      try {
        const payload = await readJsonBody<DispatchRequestPayload>(req);
        simYear = payload.year;
        prompt = `Write a sharp 2-sentence sociological commentary on Philadelphia in ${payload.year}.
City Portrait: ${payload.archetype}. Mean Human Flourishing: ${payload.meanFlourishing}/100, Equity Floor: ${payload.equityFloor}/100, Solidarity: ${payload.solidarityIndex}/100, Rational-Legal Bureaucracy: ${payload.bureaucraticRationality}/100.
Active Historical Currents: ${payload.activeCurrents.join(', ') || 'Early settlement'}.
Latest event: ${payload.headline}.
Interpret the numbers through one or two classical sociological lenses (Durkheim, Berger, Weber, Marx, Foucault, or Simmel) without jargon overload. Return JSON { "note": string }.`;

        const interaction = await withTimeout(
          ai.interactions.create({
            model: DISPATCH_MODEL,
            input: prompt,
            store: false,
            generation_config: { thinking_level: 'low' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  note: { type: 'string' },
                },
                required: ['note'],
              },
            },
          }),
          10000,
        );

        const text = interaction.output_text ?? '';
        const usage = extractTokenUsage(interaction.usage, prompt, text);
        const parsed = JSON.parse(text) as { note?: string };
        if (!parsed.note) {
          recordLlmSpan({
            req,
            endpoint: '/api/llm/dispatch',
            operation: 'chat',
            model: DISPATCH_MODEL,
            startMs,
            endMs: Date.now(),
            usage,
            fallback: true,
            reason: 'empty_dispatch',
            year: simYear,
            promptText: prompt,
            outputText: text,
          });
          sendJson(res, 200, { fallback: true });
          return;
        }
        recordLlmSpan({
          req,
          endpoint: '/api/llm/dispatch',
          operation: 'chat',
          model: DISPATCH_MODEL,
          startMs,
          endMs: Date.now(),
          usage,
          fallback: false,
          year: simYear,
          promptText: prompt,
          outputText: text,
        });
        sendJson(res, 200, {
          fallback: false,
          model: DISPATCH_MODEL,
          note: parsed.note,
        });
      } catch (err) {
        recordLlmSpan({
          req,
          endpoint: '/api/llm/dispatch',
          operation: 'chat',
          model: DISPATCH_MODEL,
          startMs,
          endMs: Date.now(),
          usage: extractTokenUsage(undefined, prompt, ''),
          fallback: true,
          reason: err instanceof Error ? err.message.slice(0, 120) : 'dispatch_failed',
          year: simYear,
          promptText: prompt,
        });
        sendJson(res, 200, { fallback: true });
      }
      return;
    }

    if (req.method === 'POST' && url === '/api/llm/guide-chat') {
      const startMs = Date.now();
      let prompt = '';
      let simYear: number | undefined;
      try {
        const payload = await readJsonBody<GuideChatPayload>(req);
        const s = payload.stateSnapshot;
        simYear = s.year;
        const eraId = s.eraId ?? 'era1';
        const personaSpec =
          GUIDE_PERSONA_BY_ERA[eraId] ?? GUIDE_PERSONA_BY_ERA.era1;
        const sym = s.currencySymbol ?? (eraId === 'era1' ? '£' : '$');
        const recentHistory = (payload.history ?? [])
          .slice(-6)
          .map((m) => `${m.role === 'holme' ? personaSpec.name : 'Steward'}: ${m.text}`)
          .join('\n');

        prompt = `${personaSpec.persona} Keep exact in-game terms unified with the UI (Anomie, Solidarity, Plausibility Structure, Human Flourishing, Equity Floor, Civic Institution) for clarity, and ground any scholarly concept briefly in tangible Philadelphia ward life. Never use empty flattery; reference the player's exact live numbers when relevant, and end with one concrete action using ONLY the exact Levers that exist in the UI:
- "Charter" a Civic Institution (Mutual-Aid Society, Civic School, Sanitation & Dispensary, Broadside & Reading Room, Artisans Guild Hall, Ward Political Club)
- "Governance Mode" (Sovereign, Disciplinary, or Biopolitical)
- "Build Rowhouses" (adds housing capacity and eases land rent)
- "Open Guilds & Trades" (reduces Cohort status exclusion)
- "City-Wide Civil Service Reform" (lowers faction patronage bias & institutional inertia)
- "Open Transit Corridor" (connects neighboring Districts along river/turnpike/canal/rail/transit links)

Live State (${s.eraLabel ?? eraId}):
- Year: ${s.year} (Turn ${s.turn}), City Portrait: ${s.archetype}
- Mean Human Flourishing: ${s.meanFlourishing}/100, Equity Floor: ${s.equityFloor}/100
- Treasury: ${sym}${s.treasury}, Political Capital: ${s.politicalCapital}
- Active Lens: ${s.activeLens}, Tutorial Step: ${s.stepTitle}
- Selected District: ${s.selectedDistrictName} (Land Rent ${s.selectedDistrictMetrics.landRent}, Solidarity ${s.selectedDistrictMetrics.solidarity}, Anomie ${s.selectedDistrictMetrics.anomie}, Plausibility ${s.selectedDistrictMetrics.plausibilityStructure}, Public Sphere ${s.selectedDistrictMetrics.publicSphere}, Mode: ${s.selectedDistrictMetrics.policingMode})
- All Districts Overview:
${(s.allDistrictsSummary ?? []).join('\n') || '(Only selected district available)'}

Recent dialogue:
${recentHistory || '(First exchange)'}
Steward asks: ${payload.message}

Return JSON { "reply": string }.`;

        const interaction = await withTimeout(
          ai.interactions.create({
            model: GUIDE_CHAT_MODEL,
            input: prompt,
            store: false,
            generation_config: { thinking_level: 'low' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  reply: { type: 'string' },
                },
                required: ['reply'],
              },
            },
          }),
          10000,
        );

        const text = interaction.output_text ?? '';
        const usage = extractTokenUsage(interaction.usage, prompt, text);
        const parsed = JSON.parse(text) as { reply?: string };
        if (!parsed.reply) {
          recordLlmSpan({
            req,
            endpoint: '/api/llm/guide-chat',
            operation: 'chat',
            model: GUIDE_CHAT_MODEL,
            startMs,
            endMs: Date.now(),
            usage,
            fallback: true,
            reason: 'empty_reply',
            year: simYear,
            promptText: prompt,
            outputText: text,
          });
          sendJson(res, 200, { fallback: true });
          return;
        }
        recordLlmSpan({
          req,
          endpoint: '/api/llm/guide-chat',
          operation: 'chat',
          model: GUIDE_CHAT_MODEL,
          startMs,
          endMs: Date.now(),
          usage,
          fallback: false,
          year: simYear,
          promptText: prompt,
          outputText: text,
        });
        sendJson(res, 200, {
          fallback: false,
          model: GUIDE_CHAT_MODEL,
          reply: parsed.reply,
        });
      } catch (err) {
        recordLlmSpan({
          req,
          endpoint: '/api/llm/guide-chat',
          operation: 'chat',
          model: GUIDE_CHAT_MODEL,
          startMs,
          endMs: Date.now(),
          usage: extractTokenUsage(undefined, prompt, ''),
          fallback: true,
          reason: err instanceof Error ? err.message.slice(0, 120) : 'guide_chat_failed',
          year: simYear,
          promptText: prompt,
        });
        sendJson(res, 200, { fallback: true });
      }
      return;
    }

    if (req.method === 'POST' && url === '/api/llm/speak') {
      const startMs = Date.now();
      let cleanText = '';
      try {
        const payload = await readJsonBody<SpeakPayload>(req);
        cleanText = (payload.text ?? '').trim().slice(0, 2400);
        if (!cleanText) {
          sendJson(res, 200, { fallback: true });
          return;
        }

        const eraId = payload.eraId ?? 'era1';
        const personaSpec =
          GUIDE_PERSONA_BY_ERA[eraId] ?? GUIDE_PERSONA_BY_ERA.era1;
        const allowedVoices = new Set(['charon', 'orus', 'kore', 'aoede']);
        const chosenVoice =
          payload.voice && allowedVoices.has(payload.voice.toLowerCase())
            ? payload.voice.toLowerCase()
            : personaSpec.voice;

        const ttsAi = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
        const interaction = await withTimeout(
          ttsAi.interactions.create({
            model: TTS_MODEL,
            input: [
              {
                type: 'user_input',
                content: [
                  {
                    type: 'text',
                    text: cleanText,
                    annotations: [
                      {
                        type: 'speech_metadata',
                        style: personaSpec.ttsStyle,
                      },
                    ],
                  },
                ],
              },
            ],
            response_modalities: ['audio'],
            store: false,
            generation_config: {
              speech_config: [{ voice: chosenVoice, language: 'en-US' }],
            },
          }),
          30000,
        );

        let audioBase64 = interaction.output_audio?.data;
        let mimeType = interaction.output_audio?.mime_type || 'audio/wav';

        if (!audioBase64 && Array.isArray(interaction.steps)) {
          for (const step of interaction.steps) {
            if (step.type === 'model_output' && Array.isArray(step.content)) {
              for (const part of step.content) {
                if (part.type === 'audio' && part.data) {
                  audioBase64 = part.data;
                  if (part.mime_type) mimeType = part.mime_type;
                  break;
                }
              }
            }
          }
        }

        const usage = extractTokenUsage(
          interaction.usage,
          cleanText,
          '',
          true,
          audioBase64?.length ?? 0,
        );

        if (!audioBase64) {
          recordLlmSpan({
            req,
            endpoint: '/api/llm/speak',
            operation: 'speech',
            model: TTS_MODEL,
            startMs,
            endMs: Date.now(),
            usage,
            fallback: true,
            reason: 'empty_audio',
            promptText: cleanText,
            isAudio: true,
          });
          sendJson(res, 200, { fallback: true });
          return;
        }

        recordLlmSpan({
          req,
          endpoint: '/api/llm/speak',
          operation: 'speech',
          model: TTS_MODEL,
          startMs,
          endMs: Date.now(),
          usage,
          fallback: false,
          promptText: cleanText,
          outputText: `[audio:${mimeType} bytes~${Math.round((audioBase64.length * 3) / 4)}]`,
          isAudio: true,
        });
        sendJson(res, 200, {
          fallback: false,
          model: TTS_MODEL,
          audioBase64,
          mimeType,
        });
      } catch (err) {
        recordLlmSpan({
          req,
          endpoint: '/api/llm/speak',
          operation: 'speech',
          model: TTS_MODEL,
          startMs,
          endMs: Date.now(),
          usage: extractTokenUsage(undefined, cleanText, '', true, 0),
          fallback: true,
          reason: err instanceof Error ? err.message.slice(0, 120) : 'tts_failed',
          promptText: cleanText,
          isAudio: true,
        });
        sendJson(res, 200, { fallback: true });
      }
      return;
    }

    next();
  };
}
