export interface ModelRate {
  inputPer1M: number;
  outputPer1M: number;
  thoughtPer1M: number;
  cachedPer1M: number;
  audioOutputPer1M?: number;
  notes: string;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  thoughtTokens?: number;
  cachedTokens?: number;
  estimated?: boolean;
}

export interface AssetCostEntry {
  id: string;
  assetPath: string;
  label: string;
  provider: string;
  modelOrVoice: string;
  estimatedUsd: number;
  notes: string;
}

export const DEFAULT_MODEL_PRICING: Record<string, ModelRate> = {
  'gemini-3.5-flash-lite': {
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    thoughtPer1M: 0.4,
    cachedPer1M: 0.025,
    notes: 'Street Voices rapid batch model',
  },
  'gemini-4-hydrogen': {
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    thoughtPer1M: 2.5,
    cachedPer1M: 0.075,
    notes: 'Sociological dispatches & Thomas Holme interactive tutor',
  },
  'gemini-3.8-flash-lite-tts': {
    inputPer1M: 0.5,
    outputPer1M: 6.0,
    thoughtPer1M: 0,
    cachedPer1M: 0.125,
    audioOutputPer1M: 6.0,
    notes: 'Gemini TTS (2026 standard tier: $0.50/1M text in, $6.00/1M audio out)',
  },
  default: {
    inputPer1M: 0.5,
    outputPer1M: 2.5,
    thoughtPer1M: 2.5,
    cachedPer1M: 0.1,
    notes: 'Fallback rate for unlisted models',
  },
};

export const DEFAULT_ASSET_LEDGER: AssetCostEntry[] = [
  {
    id: 'holme-portrait',
    assetPath: 'public/assets/thomas-holme-portrait.jpg',
    label: 'Thomas Holme Engraved Portrait',
    provider: 'Gemini Image (Nano Banana)',
    modelOrVoice: 'image-generator',
    estimatedUsd: 0.04,
    notes: 'One-time 17th-century copperplate portrait generated during build',
  },
  {
    id: 'prologue-plates',
    assetPath: 'public/assets/prologue-1..5.jpg',
    label: 'Between Two Rivers Archival Plates (5)',
    provider: 'Gemini Image (Nano Banana)',
    modelOrVoice: 'image-generator',
    estimatedUsd: 0.2,
    notes: 'Five historical panoramic plates ($0.04 each est.)',
  },
  {
    id: 'prologue-narration',
    assetPath: 'public/audio/prologue-1..5.mp3',
    label: 'Prologue Voiceover Narration (5 clips)',
    provider: 'ElevenLabs',
    modelOrVoice: 'George (British Warm Narrator)',
    estimatedUsd: 0.18,
    notes: 'Pre-rendered MP3 narration (~1,200 characters)',
  },
  {
    id: 'adaptive-music',
    assetPath: 'public/audio/{colonial-delaware-pastoral,industrial-tension-wards,commonwealth-flourishing}.mp3',
    label: 'Era 1 Adaptive Chamber Soundtrack (3 tracks)',
    provider: 'ACE Music',
    modelOrVoice: 'ACE Studio Web',
    estimatedUsd: 0,
    notes: 'Generated under flat studio/subscription plan',
  },
  {
    id: 'elevenlabs-sfx',
    assetPath: 'public/audio/sfx/*.mp3',
    label: 'Archival UI & Civic Action Sound Effects (8 clips)',
    provider: 'ElevenLabs',
    modelOrVoice: 'eleven_text_to_sound_v3',
    estimatedUsd: 0.08,
    notes: 'Pre-rendered tactile foley & civic cues (0.6–2.2s each)',
  },
  {
    id: 'multi-era-portraits',
    assetPath: 'public/assets/{dubois,alexander,archivist}-portrait.jpg',
    label: 'Eras 2–4 Historical Guide Portraits (3)',
    provider: 'Gemini Image (Nano Banana)',
    modelOrVoice: 'image-generator',
    estimatedUsd: 0.12,
    notes: 'Du Bois, Sadie T.M. Alexander, and Dr. Mara Osei guide portraits ($0.04 each est.)',
  },
  {
    id: 'multi-era-prologue-plates',
    assetPath: 'public/assets/era{2,3,4}-prologue-{1..4}.jpg',
    label: 'Eras 2–4 Archival Prologue Plates (12)',
    provider: 'Gemini Image (Nano Banana)',
    modelOrVoice: 'image-generator',
    estimatedUsd: 0.48,
    notes: 'Twelve 16:9 panoramic plates spanning 1854–2050 ($0.04 each est.)',
  },
  {
    id: 'multi-era-tts-narration',
    assetPath: 'public/audio/era{2,3,4}-{prologue,tour-step}-*.mp3',
    label: 'Eras 2–4 Guide & Prologue Narration (27 clips)',
    provider: 'Gemini TTS',
    modelOrVoice: 'gemini-3.8-flash-lite-tts (Orus, Kore, Aoede)',
    estimatedUsd: 0.12,
    notes: 'Prerecorded narration for Eras 2–4 prologues & 5-step guided tours',
  },
];

export function resolveModelRate(
  model: string,
  overrides?: Record<string, Partial<ModelRate>>,
): ModelRate {
  const base = DEFAULT_MODEL_PRICING[model] ?? DEFAULT_MODEL_PRICING.default;
  const override = overrides?.[model];
  if (!override) return base;
  return {
    ...base,
    ...override,
  };
}

export function estimateCostUsd(
  model: string,
  usage: TokenUsage,
  overrides?: Record<string, Partial<ModelRate>>,
  isAudioOutput = false,
): number {
  const rate = resolveModelRate(model, overrides);
  const cachedTokens = Math.min(usage.inputTokens, Math.max(0, usage.cachedTokens ?? 0));
  const uncachedInputTokens = Math.max(0, usage.inputTokens - cachedTokens);
  const thoughtTokens = Math.max(0, usage.thoughtTokens ?? 0);
  const outputRate =
    isAudioOutput && typeof rate.audioOutputPer1M === 'number'
      ? rate.audioOutputPer1M
      : rate.outputPer1M;

  const usd =
    (uncachedInputTokens / 1_000_000) * rate.inputPer1M +
    (cachedTokens / 1_000_000) * rate.cachedPer1M +
    (usage.outputTokens / 1_000_000) * outputRate +
    (thoughtTokens / 1_000_000) * rate.thoughtPer1M;

  return Math.round(usd * 1_000_000) / 1_000_000;
}
