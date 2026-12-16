import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ERA_PRESENTATION_LIST, ERA_PRESENTATIONS } from './eraPresentation';

describe('eraPresentation narration & subtitle integrity', () => {
  it('joins every prologue slide cues cleanly into its full subtitle script', () => {
    for (const era of ERA_PRESENTATION_LIST) {
      for (const slide of era.prologueSlides) {
        const joined = slide.cues
          .map((c) => c.text)
          .join(' ')
          .replace(/—\s+/g, '—');
        expect(joined).toBe(slide.subtitle);
      }
    }
  });

  it('matches Era 2–4 prologue subtitles and tour steps verbatim with prerecorded TTS audio scripts', () => {
    const scriptPath = path.resolve(
      process.cwd(),
      'scripts/generate-multi-era-audio.mjs',
    );
    const source = fs.readFileSync(scriptPath, 'utf8');
    const clipMatches = Array.from(
      source.matchAll(
        /filename:\s*'([^']+)',[\s\S]*?text:\s*'((?:\\'|[^'])+)',/g,
      ),
    );
    const scriptByFile = new Map<string, string>(
      clipMatches.map((m) => [m[1], m[2].replace(/\\'/g, "'")]),
    );

    for (const eraId of ['era2', 'era3', 'era4'] as const) {
      const pres = ERA_PRESENTATIONS[eraId];
      for (const slide of pres.prologueSlides) {
        const filename = path.basename(slide.audioSrc);
        expect(scriptByFile.get(filename)).toBe(slide.subtitle);
      }
      for (const step of pres.guide.tourSteps) {
        const filename = path.basename(step.audioSrc);
        expect(scriptByFile.get(filename)).toBe(
          step.text.replace(/ & /g, ' and '),
        );
      }
    }
  });
});
