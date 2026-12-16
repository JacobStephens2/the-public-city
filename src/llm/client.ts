import type { District, GameState, StreetVoice } from '../sim/types';

export interface LlmStatus {
  available: boolean;
  provider: 'gemini' | 'none';
  voiceModel: string;
  dispatchModel: string;
}

export function isAiDisabledByQuery(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('ai') === 'off';
}

export async function fetchLlmStatus(): Promise<LlmStatus> {
  if (isAiDisabledByQuery()) {
    return {
      available: false,
      provider: 'none',
      voiceModel: '',
      dispatchModel: '',
    };
  }
  try {
    const res = await fetch('/api/llm/status');
    if (!res.ok) throw new Error('status failed');
    return (await res.json()) as LlmStatus;
  } catch {
    return {
      available: false,
      provider: 'none',
      voiceModel: '',
      dispatchModel: '',
    };
  }
}

export async function fetchLiveStreetVoices(
  state: GameState,
  district: District,
): Promise<StreetVoice[] | null> {
  if (isAiDisabledByQuery()) return null;
  try {
    const res = await fetch('/api/llm/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year: state.year,
        districtName: district.name,
        anomie: district.anomie,
        solidarity: district.solidarity,
        plausibilityStructure: district.plausibilityStructure,
        landRent: district.landRent,
        policingMode: district.policingMode,
        recentHeadline: state.chronicle[0]?.headline ?? '',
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
      headers: { 'Content-Type': 'application/json' },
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
