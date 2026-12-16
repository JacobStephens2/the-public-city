import type { District, GameState, StreetVoice } from '../sim/types';
import { getSessionId } from '../telemetry/client';

export interface LlmStatus {
  available: boolean;
  provider: 'gemini' | 'none';
  voiceModel: string;
  dispatchModel: string;
  guideModel?: string;
  ttsModel?: string;
}

export function isAiDisabledByQuery(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('ai') === 'off';
}

let cachedStatusPromise: Promise<LlmStatus> | null = null;

export function fetchLlmStatus(): Promise<LlmStatus> {
  if (isAiDisabledByQuery()) {
    return Promise.resolve({
      available: false,
      provider: 'none',
      voiceModel: '',
      dispatchModel: '',
    });
  }
  if (!cachedStatusPromise) {
    cachedStatusPromise = fetch('/api/llm/status')
      .then((res) => {
        if (!res.ok) throw new Error('status failed');
        return res.json() as Promise<LlmStatus>;
      })
      .catch(() => ({
        available: false,
        provider: 'none' as const,
        voiceModel: '',
        dispatchModel: '',
      }));
  }
  return cachedStatusPromise;
}

export async function fetchLiveStreetVoices(
  state: GameState,
  district: District,
): Promise<StreetVoice[] | null> {
  if (isAiDisabledByQuery()) return null;
  try {
    const res = await fetch('/api/llm/voices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Philly-Session-Id': getSessionId(),
      },
      body: JSON.stringify({
        year: state.year,
        districtName: district.name,
        anomie: district.anomie,
        solidarity: district.solidarity,
        plausibilityStructure: district.plausibilityStructure,
        landRent: district.landRent,
        policingMode: district.policingMode,
        recentHeadline: state.chronicle[0]?.headline ?? '',
        recentOutcomes: state.chronicle
          .slice(0, 4)
          .map((c) => `${c.headline}: ${c.sociologicalNote}`),
        cohorts: district.cohorts.slice(0, 2).map((c) => ({
          id: c.id,
          label: c.label,
          socialClass: c.socialClass,
          origin: c.origin,
          religionWorldview: c.religionWorldview,
          wages: c.wages,
          rentBurden: c.rentBurden,
          statusExclusion: c.statusExclusion,
          flourishingOverall: c.flourishing.overall,
        })),
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      fallback?: boolean;
      voices?: { cohortId: string; quote: string }[];
    };
    if (data.fallback || !data.voices) return null;

    return data.voices.map((v, idx) => {
      const cohort =
        district.cohorts.find((c) => c.id === v.cohortId) ?? district.cohorts[idx];
      return {
        id: `ai-voice-${district.id}-${v.cohortId}-${state.year}`,
        districtId: district.id,
        cohortId: v.cohortId,
        cohortLabel: cohort?.label ?? 'Neighborhood Resident',
        quote: v.quote,
        source: 'ai' as const,
        triggerTag: 'gemini-live',
      };
    });
  } catch {
    return null;
  }
}

export async function fetchLiveSociologicalDispatch(
  state: GameState,
): Promise<string | null> {
  if (isAiDisabledByQuery()) return null;
  try {
    const res = await fetch('/api/llm/dispatch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Philly-Session-Id': getSessionId(),
      },
      body: JSON.stringify({
        year: state.year,
        archetype: state.portrait.archetype,
        meanFlourishing: state.portrait.meanFlourishing,
        equityFloor: state.portrait.equityFloor,
        solidarityIndex: state.portrait.solidarityIndex,
        bureaucraticRationality: state.portrait.bureaucraticRationality,
        activeCurrents: state.activeCurrents,
        headline: state.chronicle[0]?.headline ?? '',
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { fallback?: boolean; note?: string };
    if (data.fallback || !data.note) return null;
    return data.note;
  } catch {
    return null;
  }
}

export interface GuideChatMessage {
  role: 'user' | 'holme';
  text: string;
  source?: 'ai' | 'sim';
}

function deterministicGuideReply(
  message: string,
  state: GameState,
  district: District,
  activeLens: string,
): string {
  const q = message.toLowerCase();
  if (q.includes('anomie') || q.includes('solidarity') || q.includes('berger')) {
    return `${district.name} currently stands at Anomie ${Math.round(district.anomie)}/100 and Plausibility ${Math.round(district.plausibilityStructure)}/100. When migration or rent pressure outruns local institutions, shared expectations fray—chartering a Mutual-Aid Society or Civic School rebuilds solidarity.`;
  }
  if (q.includes('equity') || q.includes('flourish') || q.includes('score')) {
    return `Philadelphia's mean Human Flourishing is ${state.portrait.meanFlourishing}/100, while the Equity Floor (our worst-off Cohort) sits at ${state.portrait.equityFloor}/100. Raising the floor—by curbing guild exclusion in Southwark or easing rent in ${district.name}—matters as much as raising the average.`;
  }
  if (q.includes('rent') || q.includes('corridor') || q.includes('housing')) {
    return `Land rent in ${district.name} is ${Math.round(district.landRent)}/100 (active lens: ${activeLens}). Opening a Transit Corridor or building Rowhouses spreads pressure outward and connects Cohorts across wards.`;
  }
  return `In ${state.year} (${state.portrait.archetype}), you hold £${state.treasury} and ${state.politicalCapital} Political Capital. Try selecting a stressed District like Kensington or Southwark, chartering an inclusive Civic Institution, and advancing 2 years to watch the Street Voices shift.`;
}

export async function sendGuideChat(
  message: string,
  history: GuideChatMessage[],
  state: GameState,
  district: District,
  activeLens: string,
  stepTitle: string,
): Promise<{ reply: string; source: 'ai' | 'sim' }> {
  if (isAiDisabledByQuery()) {
    return {
      reply: deterministicGuideReply(message, state, district, activeLens),
      source: 'sim',
    };
  }
  try {
    const res = await fetch('/api/llm/guide-chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Philly-Session-Id': getSessionId(),
      },
      body: JSON.stringify({
        message,
        history: history.map((m) => ({ role: m.role, text: m.text })),
        stateSnapshot: {
          year: state.year,
          turn: state.turn,
          archetype: state.portrait.archetype,
          meanFlourishing: state.portrait.meanFlourishing,
          equityFloor: state.portrait.equityFloor,
          treasury: state.treasury,
          politicalCapital: state.politicalCapital,
          selectedDistrictName: district.name,
          selectedDistrictMetrics: {
            landRent: Math.round(district.landRent),
            solidarity: Math.round(district.solidarity),
            anomie: Math.round(district.anomie),
            plausibilityStructure: Math.round(district.plausibilityStructure),
            publicSphere: Math.round(district.publicSphere),
            policingMode: district.policingMode,
          },
          allDistrictsSummary: Object.values(state.districts).map((d) => {
            const pop = d.cohorts.reduce((sum, c) => sum + c.population, 0);
            return `  * ${d.name}: Pop ${pop}, Rent ${Math.round(d.landRent)}, Sol ${Math.round(d.solidarity)}, Anm ${Math.round(d.anomie)}, Mode ${d.policingMode}`;
          }),
          activeLens,
          stepTitle,
        },
      }),
    });
    if (!res.ok) throw new Error('guide-chat failed');
    const data = (await res.json()) as { fallback?: boolean; reply?: string };
    if (data.fallback || !data.reply) {
      return {
        reply: deterministicGuideReply(message, state, district, activeLens),
        source: 'sim',
      };
    }
    return { reply: data.reply, source: 'ai' };
  } catch {
    return {
      reply: deterministicGuideReply(message, state, district, activeLens),
      source: 'sim',
    };
  }
}

export async function fetchGuideSpeech(
  text: string,
): Promise<{ audioBase64: string; mimeType: string } | null> {
  if (isAiDisabledByQuery()) return null;
  try {
    const res = await fetch('/api/llm/speak', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Philly-Session-Id': getSessionId(),
      },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      fallback?: boolean;
      audioBase64?: string;
      mimeType?: string;
    };
    if (data.fallback || !data.audioBase64 || !data.mimeType) return null;
    return { audioBase64: data.audioBase64, mimeType: data.mimeType };
  } catch {
    return null;
  }
}
