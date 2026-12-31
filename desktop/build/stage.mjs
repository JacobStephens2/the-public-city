import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FONTS = [
  ['IBM Plex Sans', '@fontsource/ibm-plex-sans', 'ibm-plex-sans', [400, 500, 600, 700], ['normal']],
  ['IBM Plex Mono', '@fontsource/ibm-plex-mono', 'ibm-plex-mono', [400, 500, 600], ['normal']],
  ['Newsreader', '@fontsource-variable/newsreader', 'newsreader', ['opsz'], ['normal', 'italic']],
];

/**
 * Lays out everything that goes in the package at `app`: the two compiled
 * desktop scripts, and the web game under `game/` with its fonts made local.
 */
export async function stageApp({ root, dist, app, version, productName, demo, storeUrl }) {
  const desktop = join(root, 'desktop');
  const game = join(app, 'game');
  rmSync(app, { recursive: true, force: true });
  mkdirSync(join(game, 'desktop', 'fonts'), { recursive: true });
  cpSync(dist, game, { recursive: true });
  cpSync(join(desktop, 'icon', 'icon.png'), join(app, 'icon.png'));
  cpSync(join(desktop, 'node_modules', 'steamworks.js'), join(app, 'node_modules', 'steamworks.js'), { recursive: true });

  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'the-public-city', productName, version, main: 'main.cjs' }, null, 2));
  await build({
    entryPoints: { main: join(desktop, 'src/main.ts'), preload: join(desktop, 'src/preload.ts') },
    outdir: app,
    outExtension: { '.js': '.cjs' },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: ['electron', 'steamworks.js'],
    define: { IS_DEMO: String(demo) },
    minifySyntax: true,
    logLevel: 'warning',
  });

  // The web page asks Google for its fonts. The desktop game brings its own.
  const index = join(game, 'index.html');
  const html = readFileSync(index, 'utf8')
    .replace(/<link\b[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g, '')
    .replace('</head>', '  <link rel="stylesheet" href="/desktop/fonts.css" />\n  </head>');
  const remote = html.match(/<(?:link|script|img)\b[^>]*(?:href|src)="(https?:)?\/\/[^>]*>/);
  if (remote) throw new Error(`index.html needs the network: ${remote[0]}`);
  if (!html.includes('/desktop/fonts.css')) throw new Error('index.html has no </head>');
  writeFileSync(index, html);

  let css = '';
  const licenses = [];
  for (const [family, pkg, file, weights, styles] of FONTS) {
    const from = join(desktop, 'node_modules', pkg);
    licenses.push([family, readFileSync(join(from, 'LICENSE'), 'utf8')]);
    for (const subset of ['latin', 'latin-ext'])
      for (const weight of weights)
        for (const style of styles) {
          const name = `${file}-${subset}-${weight}-${style}.woff2`;
          cpSync(join(from, 'files', name), join(game, 'desktop', 'fonts', name));
          css += `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight === 'opsz' ? '200 800' : weight};font-display:block;src:url(/desktop/fonts/${name}) format("woff2");unicode-range:${RANGES[subset]}}\n`;
        }
  }
  writeFileSync(join(game, 'desktop', 'fonts.css'), css);

  if (demo) {
    for (const name of ['demo-end.css', 'demo-end.js']) cpSync(join(desktop, 'static', name), join(game, 'desktop', name));
    writeFileSync(join(game, 'demo-end.html'), readFileSync(join(desktop, 'static', 'demo-end.html'), 'utf8').replace('{{storeUrl}}', storeUrl));
  }

  for (const name of ['react', 'react-dom', 'scheduler']) licenses.push([name, readFileSync(join(root, 'node_modules', name, 'LICENSE'), 'utf8')]);
  licenses.push(['steamworks.js', readFileSync(join(desktop, 'node_modules', 'steamworks.js', 'LICENSE'), 'utf8')]);
  return licenses.map(([name, text]) => `${name}\n${'='.repeat(name.length)}\n\n${text.trim()}\n`).join('\n\n');
}

// The ranges Google Fonts and Fontsource use for these two files.
const RANGES = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
};
