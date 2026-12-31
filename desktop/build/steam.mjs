/**
 * Fills in the Steam upload scripts for a build that is already in desktop/out.
 *
 *   npm run desktop:steam            full game
 *   npm run desktop:steam -- --demo  demo
 *
 * It uploads nothing. It prints the steamcmd line that does.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const demo = process.argv.includes('--demo');
const root = resolve(import.meta.dirname, '../..');
const templates = join(root, 'desktop/steam');
const ids = JSON.parse(readFileSync(join(templates, 'ids.json'), 'utf8'));
const product = demo ? 'The Public City Demo' : 'The Public City';
const content = join(root, 'desktop/out', demo ? 'the-public-city-demo' : 'the-public-city');
const scripts = join(root, 'desktop/out/steam', demo ? 'demo' : 'full');
const folders = { windowsFolder: `windows/${product}`, macFolder: `mac-universal/${product}`, linuxFolder: `linux/${product}` };
const values = {
  app: demo ? ids.demoApp : ids.app,
  ...(demo ? ids.demoDepots : ids.depots),
  version: JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version,
  flavour: `${demo ? 'demo ' : ''}${execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()}`,
  content,
  output: join(scripts, 'logs'),
  ...folders,
};

for (const folder of Object.values(folders)) if (!existsSync(join(content, folder))) throw new Error(`Missing ${join(content, folder)}. Run npm run desktop:build${demo ? ' -- --demo' : ''} first.`);
mkdirSync(values.output, { recursive: true });
for (const file of readdirSync(templates).filter((name) => name.endsWith('.vdf')))
  writeFileSync(join(scripts, file), readFileSync(join(templates, file), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`${file} asks for {{${key}}}`);
    return values[key];
  }));

const missing = Object.entries(values).filter(([, value]) => String(value).startsWith('REPLACE_'));
if (missing.length > 0) {
  console.error(`Scripts written to ${scripts}, but Steam will refuse them until these are filled in, in desktop/steam/ids.json: ${missing.map(([key]) => key).join(', ')}`);
  process.exitCode = 1;
} else console.log(`steamcmd +login <build account> +run_app_build "${join(scripts, 'app_build.vdf')}" +quit`);
