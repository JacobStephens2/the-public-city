import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const STEPS = [
  {
    id: 1,
    text: 'Well met, Friend Steward. I am Thomas Holme, Surveyor-General of this Province under William Penn—it was my hand that drew this draught of Philadelphia between the Delaware and Schuylkill. Our true reckoning is Human Flourishing across every Cohort, especially the Equity Floor of our humblest neighbors. Begin by clicking Kensington (Shackamaxon) on the atlas map.',
  },
  {
    id: 2,
    text: 'Bare figures on a surveyor’s parchment reveal little until viewed through a clearer frame, as Peter Berger reminds us. Switch the Sociological Lens bar above the map—try Cohesion & Plausibility or Material & Rent—to bring the social forces shaping each ward into light.',
  },
  {
    id: 3,
    text: 'When newcomers arrive faster than a parish’s shared customs can mend, fellowship frays into what Durkheim names Anomie. Look to Levers on the bottom right and Charter a Civic Institution—such as a Mutual-Aid Society or Civic School—to steady the commonwealth.',
  },
  {
    id: 4,
    text: 'Each Turn spans two years of Philadelphia’s life. Before advancing, spend your Political Capital on as many Levers as you wish; when you click Advance 2 Years, taxes arrive minus upkeep, Political Capital refills (+2 or +3), Cohorts grow and migrate, rents and Anomie shift, and Street Voices answer back. Click Advance 2 Years above (or +10 Years for five turns, pausing at major historical inflections).',
  },
  {
    id: 5,
    text: 'Before I return to my drafting table, Friend Steward, weigh one brief question: when rapid migration surges into a District faster than local norms adapt, what buffers Anomie best?',
  },
];

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is required to prerecord tour audio');
  }

  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  const outDir = path.resolve(process.cwd(), 'public/audio');
  fs.mkdirSync(outDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'holme-tour-'));

  try {
    for (const step of STEPS) {
      console.log(`Generating tour step ${step.id}...`);
      const interaction = await ai.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text: step.text,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style:
                      'warm, measured, plain-spoken 17th-century English Quaker surveyor-general with calm dignity',
                  },
                ],
              },
            ],
          },
        ],
        response_modalities: ['audio'],
        store: false,
        generation_config: {
          speech_config: [{ voice: 'charon', language: 'en-US' }],
        },
      });

      let audioBase64 = interaction.output_audio?.data;
      let mimeType = interaction.output_audio?.mime_type || 'audio/wav';
      if (!audioBase64 && Array.isArray(interaction.steps)) {
        for (const s of interaction.steps) {
          if (s.type === 'model_output' && Array.isArray(s.content)) {
            for (const part of s.content) {
              if (part.type === 'audio' && part.data) {
                audioBase64 = part.data;
                if (part.mime_type) mimeType = part.mime_type;
                break;
              }
            }
          }
        }
      }

      if (!audioBase64) {
        throw new Error(`No audio returned for step ${step.id}`);
      }

      const ext = mimeType.includes('mpeg')
        ? 'mp3'
        : mimeType.includes('pcm') || mimeType.includes('l16')
          ? 'wav'
          : 'wav';
      const rawPath = path.join(tmpDir, `tour-step-${step.id}.${ext}`);
      const mp3Path = path.join(outDir, `tour-step-${step.id}.mp3`);
      fs.writeFileSync(rawPath, Buffer.from(audioBase64, 'base64'));

      execFileSync(
        'ffmpeg',
        ['-y', '-i', rawPath, '-codec:a', 'libmp3lame', '-qscale:a', '4', mp3Path],
        { stdio: 'pipe' },
      );

      const size = fs.statSync(mp3Path).size;
      console.log(`Saved ${mp3Path} (${size} bytes)`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
