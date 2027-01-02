import { readSense } from '../reader/client';
import { readLaw } from '../sim/laws/clerk';
import { normalizeReading } from '../sim/laws/normalize';
import type { LawSense } from '../sim/laws/sense';
import type { LawReading } from '../sim/laws/types';
import type { GameState } from '../sim/types';
import { getSessionId } from '../telemetry/client';
import { isAiDisabledByQuery } from './client';
import { MAX_LAW_LENGTH, buildLawPrompt } from './lawPrompt';

/** A page that hosts the game may offer a model: it takes a prompt and gives back text. */
export type HostAsk = (prompt: string) => Promise<string>;

/** Asks a model to read a law. A `HostAsk` fits; the game's own server uses only the law and builds the prompt itself. */
export type LawAsk = (prompt: string, law: { text: string; year: number }) => Promise<string>;

declare global {
  interface Window {
    publicCityAsk?: HostAsk;
  }
}

export const LAW_TIMEOUT_MS = 12_000;

/** The game's own server, which holds the key. */
export const askServer: LawAsk = async (_prompt, { text, year }) => {
  const res = await fetch('/api/llm/law', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Philly-Session-Id': getSessionId() },
    body: JSON.stringify({ text: text.slice(0, MAX_LAW_LENGTH), year }),
    signal: AbortSignal.timeout(LAW_TIMEOUT_MS),
  });
  const data = (await res.json()) as { fallback?: boolean; text?: string };
  if (!res.ok || data.fallback || !data.text) throw new Error('No live reading');
  return data.text;
};

/** The model on hand: the host page's if it has one, else the server's. None when the player has turned AI off. */
function findAsk(): LawAsk | undefined {
  if (isAiDisabledByQuery()) return undefined;
  return typeof window.publicCityAsk === 'function' ? window.publicCityAsk : askServer;
}

/** Models sometimes wrap JSON in a fence or a sentence. */
function parseAnswer(answer: string): unknown {
  return JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1));
}

async function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work, new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error('Too slow')), ms)))]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Reads a law with a live model if there is one. If there is not, or if it is slow, broken or answers nonsense, the
 * clerk reads it with the help of the trained reader that ships with the game. Always resolves. Whatever the model says
 * is checked by `normalizeReading`.
 */
export async function readLawLive(
  text: string,
  state: Pick<GameState, 'year' | 'districts'>,
  ask: LawAsk | undefined = findAsk(),
  senseOf: (text: string) => Promise<LawSense | undefined> = readSense,
): Promise<LawReading> {
  const clerk = async () => readLaw(text, { year: state.year, state, sense: text.trim() ? await senseOf(text) : undefined });
  if (!ask || !text.trim()) return clerk();
  try {
    const { year } = state;
    const answer = await withDeadline(ask(buildLawPrompt(text, year), { text, year }), LAW_TIMEOUT_MS);
    const reading = normalizeReading(parseAnswer(answer));
    if (!reading) return clerk();
    // "The player's own words" must be the player's own.
    const clauses = reading.clauses.map((c) => (c.words && text.includes(c.words) ? c : { ...c, words: text.trim().slice(0, 200) }));
    return { ...reading, clauses, reader: 'live' };
  } catch {
    return clerk();
  }
}
