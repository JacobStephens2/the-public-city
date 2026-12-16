import fs from 'node:fs';
import path from 'node:path';

const SFX_SPECS = [
  {
    id: 'select-ward',
    duration_seconds: 0.6,
    prompt_influence: 0.5,
    text: 'Soft dry wooden map pin tap on heavy rag parchment paper, subtle tactile click, no music, clean studio foley',
  },
  {
    id: 'switch-lens',
    duration_seconds: 0.7,
    prompt_influence: 0.5,
    text: 'Delicate brass drafting compass and optical glass lens click, subtle crisp antique instrument switch, no music',
  },
  {
    id: 'charter-institution',
    duration_seconds: 1.6,
    prompt_influence: 0.55,
    text: 'Warm small colonial brass handbell gentle chime followed by a soft wax seal press on parchment, warm acoustic, no background noise',
  },
  {
    id: 'build-corridor',
    duration_seconds: 1.4,
    prompt_influence: 0.5,
    text: 'Warm brief wooden mallet carpentry tap and gentle timber framing knock, crisp short construction cue, no crowd',
  },
  {
    id: 'policy-decree',
    duration_seconds: 1.2,
    prompt_influence: 0.55,
    text: 'Crisp thick parchment document unrolling with a single soft wooden gavel tap, quiet historic hall acoustics',
  },
  {
    id: 'turn-advance',
    duration_seconds: 1.8,
    prompt_influence: 0.55,
    text: 'Single warm antique tall-case clock mellow chime and crisp heavy book page turn, refined archival cue',
  },
  {
    id: 'inflection-alert',
    duration_seconds: 2.2,
    prompt_influence: 0.55,
    text: 'Single solemn distant bronze civic tower bell toll resonating softly, historic 18th century town bell, clean fade',
  },
  {
    id: 'ui-open',
    duration_seconds: 0.6,
    prompt_influence: 0.5,
    text: 'Soft single crisp paper ledger folio page turn, subtle quiet parchment rustle',
  },
];

async function generateOne(apiKey, spec, modelId) {
  const res = await fetch(
    'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: spec.text,
        duration_seconds: spec.duration_seconds,
        prompt_influence: spec.prompt_influence,
        ...(modelId ? { model_id: modelId } : {}),
      }),
    },
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`ElevenLabs ${res.status}: ${errText}`);
    err.status = res.status;
    throw err;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return buf;
}

async function main() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY is required to generate SFX');
  }
  const force = process.argv.includes('--force');
  const outDir = path.resolve(process.cwd(), 'public/audio/sfx');
  fs.mkdirSync(outDir, { recursive: true });

  let preferredModel = 'eleven_text_to_sound_v3';

  for (const spec of SFX_SPECS) {
    const outPath = path.join(outDir, `${spec.id}.mp3`);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 3000) {
      console.log(`Skipping existing ${spec.id}.mp3`);
      continue;
    }

    console.log(`Generating ${spec.id}.mp3 (${preferredModel || 'default'})...`);
    let buf;
    try {
      buf = await generateOne(apiKey, spec, preferredModel);
    } catch (err) {
      if ((err.status === 400 || err.status === 422) && preferredModel === 'eleven_text_to_sound_v3') {
        console.warn(`Falling back to eleven_text_to_sound_v2 for ${spec.id}: ${err.message}`);
        preferredModel = 'eleven_text_to_sound_v2';
        buf = await generateOne(apiKey, spec, preferredModel);
      } else {
        throw err;
      }
    }

    fs.writeFileSync(outPath, buf);
    console.log(`Saved ${outPath} (${buf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
