import { GoogleGenAI } from '@google/genai';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY env var missing.');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });

const CLIPS = [
  // Era 2: W.E.B. Du Bois (voice: orus)
  {
    filename: 'era2-prologue-1.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking with grave clarity',
    text: 'In 1854, Consolidation binds twenty-eight boroughs and townships into one industrial colossus. From Baldwin’s locomotive foundries to Kensington’s brick mills, workshop smoke rises above one hundred thousand new rowhouses.',
  },
  {
    filename: 'era2-prologue-2.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking with grave clarity',
    text: 'Equal transit does not yield without struggle. Octavius Catto, Caroline LeCount, and Pennsylvania Equal Rights organizers board segregated horsecars until the 1867 statute tears down the color bar—only for the 1871 election riot to test the city’s nerve.',
  },
  {
    filename: 'era2-prologue-3.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking with grave clarity',
    text: 'From a room over the College Settlement on Lombard Street, W.E.B. Du Bois interviews five thousand Black Philadelphians across Ward Seven. His maps prove a lasting truth: urban distress is forged by closed trades, steep alleys, and contractor machines.',
  },
  {
    filename: 'era2-prologue-4.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking with grave clarity',
    text: 'Between William Penn’s statue atop City Hall and the crowded docks of Southwark, immigration waves, textile strikes, and wartime contagion collide. Guide Philadelphia from 1854 to 1920—and judge whose neighborhood rises.',
  },
  {
    filename: 'era2-tour-step-1.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking directly to a colleague',
    text: 'Good day, Steward. I am W.E.B. Du Bois. Here at the Settlement on Lombard Street—and north through the textile mills of Kensington—a consolidated city boasts smoky prosperity while concealing sharp color lines and crowded tenements. Click Kensington on the atlas to inspect our industrial working wards.',
  },
  {
    filename: 'era2-tour-step-2.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking directly to a colleague',
    text: 'Citywide totals flatter the broad boulevards while masking distress behind the alleys. Toggle the Sociological Lens above the map to examine Cohesion and Plausibility or Status Exclusion—seeing how opportunity and closure diverge block by block.',
  },
  {
    filename: 'era2-tour-step-3.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking directly to a colleague',
    text: 'Across the Seventh Ward and Southwark, mutual-aid lodges, Black churches, trade halls, and clinics hold households together against industrial churn. Open Levers below to Charter a Civic Institution or open a closed guild barrier.',
  },
  {
    filename: 'era2-tour-step-4.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking directly to a colleague',
    text: 'Each turn spans two rapid years of streetcar expansion, arriving dockworkers, and machine politics. Spend your Political Capital thoughtfully, then click Advance 2 Years above to collect tax revenue, watch Cohorts adapt, and weigh the historical inflections ahead.',
  },
  {
    filename: 'era2-tour-step-5.mp3',
    voice: 'orus',
    style:
      'measured, scholarly, earnest 19th-century African American historian and sociologist speaking directly to a colleague',
    text: 'Before I resume my door-to-door schedule interviews, answer one question: what is the danger of judging Philadelphia solely by mean wealth along Broad Street?',
  },

  // Era 3: Sadie T.M. Alexander (voice: kore)
  {
    filename: 'era3-prologue-1.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney speaking with warmth and resolve',
    text: 'Trains from Virginia, Georgia, and the Carolinas pour thousands into Philadelphia during the Great Migration. Economist Sadie Tanner Mossell Alexander steps onto North Philly stoops to trace every family’s struggle for decent housing and fair wages.',
  },
  {
    filename: 'era3-prologue-2.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney speaking with warmth and resolve',
    text: 'In 1937, federal Home Owners’ Loan Corporation appraisers shade Southwark, West Philadelphia, and Spring Garden in red—Grade D, Hazardous. Credit dries up inside the lines while suburban highways subsidize Tiebout exit outward.',
  },
  {
    filename: 'era3-prologue-3.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney speaking with warmth and resolve',
    text: 'Voters dismantle seventy years of machine patronage with the 1951 Home Rule Charter, creating an independent Civil Service and the Commission on Human Relations. Soon, Leon Sullivan’s OIC and selective patronage force closed shops to open.',
  },
  {
    filename: 'era3-prologue-4.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney speaking with warmth and resolve',
    text: 'As factories shed two hundred thousand jobs, planners propose sweeping towers in Society Hill and an expressway trench along South Street. Between displacement and civic solidarity, trace Philadelphia’s twentieth-century crossroads.',
  },
  {
    filename: 'era3-tour-step-1.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney advising a civic planner',
    text: 'Welcome, Steward. I am Sadie Tanner Mossell Alexander. Whether surveying Black migrant households in the Twenty-Ninth Ward or defending equal employment on the 1951 Home Rule Charter, I have learned that lines on credit maps become facts in brick and rent. Click Kensington on the map to examine factory closure and housing strain.',
  },
  {
    filename: 'era3-tour-step-2.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney advising a civic planner',
    text: 'Switch the Sociological Lens above the map to compare Cohesion and Plausibility, Status Exclusion, and Material and Rent. You will see immediately where redlining starves mortgages while subsidized suburban corridors pull capital outward.',
  },
  {
    filename: 'era3-tour-step-3.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney advising a civic planner',
    text: 'Civil-service rules, fair-housing ordinances, and community training centers dismantle legal closure before highways split neighborhoods in two. Open Levers on the lower right and Charter a Civic Institution or Open Guilds and Trades.',
  },
  {
    filename: 'era3-tour-step-4.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney advising a civic planner',
    text: 'Each turn advances Philadelphia two years through depression, wartime transit strikes, Charter reform, and urban renewal. Once your Political Capital is spent, click Advance 2 Years above to watch policy collide with demographic currents.',
  },
  {
    filename: 'era3-tour-step-5.mp3',
    voice: 'kore',
    style:
      'crisp, poised, deeply analytical mid-century Philadelphia economist and civil rights attorney advising a civic planner',
    text: 'Before I head back to the Commission on Human Relations, weigh this question: when federal credit maps redline older rowhouse wards, what policy counters compounding decay?',
  },

  // Era 4: Dr. Mara Osei (voice: aoede)
  {
    filename: 'era4-prologue-1.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist with engaged civic warmth',
    text: 'In the 1980s, Center City lifts above William Penn’s hat even as vacant factories haunt Kensington and a fractured 1985 Osage Avenue crisis shakes civic legitimacy to its core.',
  },
  {
    filename: 'era4-prologue-2.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist with engaged civic warmth',
    text: 'Universities and hospitals become Philadelphia’s economic anchor, followed by a ten-year construction abatement that sparks rowhouse infill—forcing a high-stakes choice between unbridled speculation and Longtime Owner protections.',
  },
  {
    filename: 'era4-prologue-3.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist with engaged civic warmth',
    text: 'Beneath Reading Terminal’s iron shed and along Southeast Asian and Latin American corridors in South Philadelphia, Elijah Anderson’s cosmopolitan canopy thrives wherever public commons knit strangers together.',
  },
  {
    filename: 'era4-prologue-4.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist with engaged civic warmth',
    text: 'At Philadelphia’s 2026 Semiquincentennial, SEPTA lifelines and scorching summer heat islands hang in the balance. Chart the path to 2050—and build a public city where every ward can breathe and belong.',
  },
  {
    filename: 'era4-tour-step-1.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist guiding a colleague',
    text: 'Welcome to the Municipal Archive, Steward. I am Dr. Mara Osei. After 1980, Philadelphia reinvented itself around Eds and Meds anchors and vibrant immigrant corridors—yet blight, addiction, and gentrification divide neighboring blocks. Click Kensington on the map to examine post-industrial strain up close.',
  },
  {
    filename: 'era4-tour-step-2.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist guiding a colleague',
    text: 'Use the Sociological Lens bar above the map to toggle between Material and Rent and Cohesion and Plausibility. You will spot the gap between Center City infill booms and rising rent pressure on longtime working families.',
  },
  {
    filename: 'era4-tour-step-3.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist guiding a colleague',
    text: 'Community land trusts, neighborhood health clinics, and connected regional transit corridors keep growth from displacing longstanding residents. Use Levers below to Charter a Civic Institution or upgrade Housing and Transit.',
  },
  {
    filename: 'era4-tour-step-4.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist guiding a colleague',
    text: 'Each turn moves two years closer to Philadelphia’s 2050 compact. Balance anchor PILOTs, LOOP homeowner protection, and SEPTA lifelines, then click Advance 2 Years above to track the city’s trajectory.',
  },
  {
    filename: 'era4-tour-step-5.mp3',
    voice: 'aoede',
    style:
      'thoughtful, clear, contemporary urban sociologist and Philadelphia city archivist guiding a colleague',
    text: 'Before returning to the archive stacks, weigh one question: how does a post-industrial city harness infill growth without displacing longtime Black, Latino, Asian, and working-class residents?',
  },
];

async function generateClip(clip, outDir, tmpDir) {
  const mp3Path = path.join(outDir, clip.filename);
  if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 1000) {
    console.log(`Skipping ${clip.filename} (already exists)`);
    return;
  }

  console.log(`Generating ${clip.filename} (voice=${clip.voice})...`);
  const interaction = await ai.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'user_input',
        content: [
          {
            type: 'text',
            text: clip.text,
            annotations: [
              {
                type: 'speech_metadata',
                style: clip.style,
              },
            ],
          },
        ],
      },
    ],
    response_modalities: ['audio'],
    store: false,
    generation_config: {
      speech_config: [{ voice: clip.voice, language: 'en-US' }],
    },
  });

  let audioBase64 = interaction.output_audio?.data;
  if (!audioBase64 && Array.isArray(interaction.steps)) {
    for (const s of interaction.steps) {
      if (s.type === 'model_output' && Array.isArray(s.content)) {
        for (const part of s.content) {
          if (part.type === 'audio' && part.data) {
            audioBase64 = part.data;
            break;
          }
        }
      }
    }
  }

  if (!audioBase64) {
    throw new Error(`No audio returned for ${clip.filename}`);
  }

  const rawPath = path.join(tmpDir, `${clip.filename}.wav`);
  fs.writeFileSync(rawPath, Buffer.from(audioBase64, 'base64'));
  execFileSync(
    'ffmpeg',
    ['-y', '-i', rawPath, '-codec:a', 'libmp3lame', '-qscale:a', '4', mp3Path],
    { stdio: 'pipe' },
  );
  const size = fs.statSync(mp3Path).size;
  console.log(`  Saved ${clip.filename} (${size} bytes)`);
}

async function main() {
  const outDir = path.resolve(process.cwd(), 'public', 'audio');
  fs.mkdirSync(outDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'multi-era-tts-'));

  try {
    for (const clip of CLIPS) {
      let attempt = 0;
      while (attempt < 3) {
        try {
          await generateClip(clip, outDir, tmpDir);
          break;
        } catch (err) {
          attempt += 1;
          console.warn(
            `  Attempt ${attempt} failed for ${clip.filename}: ${err instanceof Error ? err.message : String(err)}`,
          );
          if (attempt >= 3) throw err;
          await new Promise((r) => setTimeout(r, 1500 * attempt));
        }
      }
    }
    console.log(`All ${CLIPS.length} multi-era audio files ready!`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
