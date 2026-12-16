import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';

const VOICE_MODEL = 'gemini-3.5-flash-lite';
const DISPATCH_MODEL = 'gemini-4-hydrogen';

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

    if (req.method === 'GET' && url === '/api/llm/status') {
      sendJson(res, 200, {
        available: Boolean(apiKey),
        provider: apiKey ? 'gemini' : 'none',
        voiceModel: VOICE_MODEL,
        dispatchModel: DISPATCH_MODEL,
      });
      return;
    }

    if (!apiKey) {
      sendJson(res, 200, { fallback: true, reason: 'no_api_key' });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });

    if (req.method === 'POST' && url === '/api/llm/voices') {
      try {
        const payload = await readJsonBody<VoiceRequestPayload>(req);
        const prompt = `You are writing brief, period-grounded Street Voices (1-2 sentences each, in character) for a historical sociological simulation of Philadelphia in ${payload.year}.
District: ${payload.districtName} (Anomie ${payload.anomie}/100, Solidarity ${payload.solidarity}/100, Plausibility Structure ${payload.plausibilityStructure}/100, Land Rent ${payload.landRent}/100, Policing Mode: ${payload.policingMode}).
Recent civic context: ${payload.recentHeadline}.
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
        const parsed = JSON.parse(text) as {
          voices?: { cohortId: string; quote: string }[];
        };
        if (!Array.isArray(parsed.voices) || parsed.voices.length === 0) {
          sendJson(res, 200, { fallback: true, reason: 'empty_voices' });
          return;
        }
        sendJson(res, 200, {
          fallback: false,
          model: VOICE_MODEL,
          voices: parsed.voices,
        });
      } catch {
        sendJson(res, 200, { fallback: true, reason: 'generation_failed' });
      }
      return;
    }

    if (req.method === 'POST' && url === '/api/llm/dispatch') {
      try {
        const payload = await readJsonBody<DispatchRequestPayload>(req);
        const prompt = `Write a sharp 2-sentence sociological commentary on Philadelphia in ${payload.year}.
City Portrait: ${payload.archetype}. Mean Human Flourishing: ${payload.meanFlourishing}/100, Equity Floor: ${payload.equityFloor}/100, Solidarity: ${payload.solidarityIndex}/100, Rational-Legal Bureaucracy: ${payload.bureaucraticRationality}/100.
Active Historical Currents: ${payload.activeCurrents.join(', ') || 'Early settlement'}.
Latest event: ${payload.headline}.
Interpret the numbers through one or two classical sociological lenses (Durkheim, Berger, Weber, Marx, Foucault, or Simmel) without jargon overload. Return JSON { "note": string }.`;

        const interaction = await withTimeout(
          ai.interactions.create({
            model: DISPATCH_MODEL,
            input: prompt,
            store: false,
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
        const parsed = JSON.parse(text) as { note?: string };
        if (!parsed.note) {
          sendJson(res, 200, { fallback: true });
          return;
        }
        sendJson(res, 200, {
          fallback: false,
          model: DISPATCH_MODEL,
          note: parsed.note,
        });
      } catch {
        sendJson(res, 200, { fallback: true });
      }
      return;
    }

    next();
  };
}
