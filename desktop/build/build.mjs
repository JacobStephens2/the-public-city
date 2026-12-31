/**
 * Builds the desktop game.
 *
 *   npm run desktop:build                      every platform, full game
 *   npm run desktop:build -- --demo            every platform, demo
 *   npm run desktop:build -- --targets=linux   just one (comma-separated)
 *   npm run desktop:build -- --keep-web        use the dist/ that is already there
 *   npm run desktop:build -- --out=/some/dir   put the finished files elsewhere
 *
 * Runs on Linux x64 or a Mac. Nothing is signed with a real certificate.
 */
import { FuseV1Options, FuseVersion, flipFuses } from '@electron/fuses';
import { packager } from '@electron/packager';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, closeSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { archive, walk } from './archive.mjs';
import { ELECTRON_VERSION, fetchElectron, fetchRcodesign } from './electron.mjs';
import { stageApp } from './stage.mjs';

process.env.TZ = 'UTC';
const TARGETS = {
  windows: { platform: 'win32', arch: 'x64', ext: 'zip' },
  linux: { platform: 'linux', arch: 'x64', ext: 'tar.gz' },
  'mac-arm64': { platform: 'darwin', arch: 'arm64', ext: 'zip' },
  'mac-x64': { platform: 'darwin', arch: 'x64', ext: 'zip' },
  // One app for both kinds of Mac, for Steam. Made from the two above.
  'mac-universal': { platform: 'darwin', arch: 'universal', ext: 'zip' },
};

const { values: args } = parseArgs({ options: { demo: { type: 'boolean', default: false }, targets: { type: 'string', default: Object.keys(TARGETS).join() }, out: { type: 'string' }, 'keep-web': { type: 'boolean', default: false } } });
const root = resolve(import.meta.dirname, '../..');
const desktop = join(root, 'desktop');
const cache = join(desktop, '.cache');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const { app: appId } = JSON.parse(readFileSync(join(desktop, 'steam/ids.json'), 'utf8'));
const productName = args.demo ? 'The Public City Demo' : 'The Public City';
const slug = args.demo ? 'the-public-city-demo' : 'the-public-city';
const work = join(desktop, 'out', slug);
const out = resolve(args.out ?? join(desktop, 'out', 'packages'));
const stamp = new Date(Number(process.env.SOURCE_DATE_EPOCH ?? execFileSync('git', ['log', '-1', '--format=%ct'], { cwd: root })) * 1000);

const wanted = args.targets.split(',');
for (const name of wanted) if (!TARGETS[name]) throw new Error(`Unknown target "${name}". Choose from: ${Object.keys(TARGETS).join(', ')}`);
const slices = new Set(wanted.flatMap((name) => (name === 'mac-universal' ? ['mac-arm64', 'mac-x64'] : [name])));

if (!args['keep-web']) execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
const licenses = await stageApp({
  root,
  dist: join(root, 'dist'),
  app: join(work, 'app'),
  version,
  productName,
  demo: args.demo,
  storeUrl: /^\d+$/.test(appId) ? `https://store.steampowered.com/app/${appId}/` : 'https://store.steampowered.com/search/?term=The+Public+City',
});
fetchElectron(cache, [...slices].map((name) => `${TARGETS[name].platform}-${TARGETS[name].arch}`));

mkdirSync(out, { recursive: true });
const folders = {};
for (const name of slices) folders[name] = await pack(name);
if (wanted.includes('mac-universal')) folders['mac-universal'] = joinMacApps(folders['mac-x64'], folders['mac-arm64']);
for (const name of Object.keys(folders)) if (name.startsWith('mac-')) signForLocalUse(join(folders[name], `${productName}.app`));

for (const name of wanted) {
  const file = `${slug}-${version}-${name}.${TARGETS[name].ext}`;
  await archive(folders[name], join(out, file), stamp);
  const { size } = lstatSync(join(out, file));
  const unpacked = walk(folders[name]).reduce((sum, { stat }) => sum + (stat.isFile() ? stat.size : 0), 0);
  console.log(`${file}  ${(size / 1e6).toFixed(1)} MB packed, ${(unpacked / 1e6).toFixed(1)} MB unpacked`);
}
const sums = readdirSync(out)
  .filter((file) => /\.(zip|tar\.gz)$/.test(file))
  .sort()
  .map((file) => `${createHash('sha256').update(readFileSync(join(out, file))).digest('hex')} *${file}\n`);
writeFileSync(join(out, 'SHA256SUMS.txt'), sums.join(''));

/** Puts the game into Electron for one platform. Returns the folder a player would unzip. */
async function pack(name) {
  const { platform, arch } = TARGETS[name];
  const steamFolder = { win32: 'win64', linux: 'linux64', darwin: 'osx' }[platform];
  const [made] = await packager({
    dir: join(work, 'app'),
    out: join(work, 'packed'),
    overwrite: true,
    quiet: true,
    prune: false,
    name: productName,
    executableName: platform === 'linux' ? 'the-public-city-game' : productName,
    platform,
    arch,
    electronVersion: ELECTRON_VERSION,
    electronZipDir: cache,
    asar: { unpack: '**/*.{node,so,dll,dylib}' },
    icon: join(desktop, 'icon', 'icon'),
    appVersion: version,
    appBundleId: args.demo ? 'org.thepubliccity.demo' : 'org.thepubliccity.game',
    appCategoryType: 'public.app-category.simulation-games',
    appCopyright: 'Copyright (c) 2026 the makers of The Public City',
    win32metadata: { CompanyName: 'The Public City', FileDescription: productName, ProductName: productName },
    afterCopy: [
      ({ buildPath }) => {
        const dist = join(buildPath, 'node_modules/steamworks.js/dist');
        for (const folder of readdirSync(dist)) if (folder !== steamFolder) rmSync(join(dist, folder), { recursive: true });
        rmSync(join(dist, 'win64/steam_api64.lib'), { force: true });
      },
    ],
  });
  const folder = join(work, name, productName);
  rmSync(join(work, name), { recursive: true, force: true });
  mkdirSync(join(work, name));
  renameSync(made, folder);

  trimLanguages(folder, platform);
  writeFileSync(join(folder, 'THIRD-PARTY-LICENSES.txt'), licenses);
  if (existsSync(join(folder, 'LICENSE'))) renameSync(join(folder, 'LICENSE'), join(folder, 'LICENSE.electron.txt'));
  const program = { win32: `${productName}.exe`, linux: 'the-public-city-game', darwin: `${productName}.app` }[platform];
  await flipFuses(join(folder, program), {
    version: FuseVersion.V1,
    // The game program cannot be turned into a general script runner.
    [FuseV1Options.RunAsNode]: false,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
    [FuseV1Options.OnlyLoadAppFromAsar]: true,
    [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: platform !== 'linux',
    [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  });
  if (platform === 'linux') {
    copyFileSync(join(desktop, 'static/linux-launcher.sh'), join(folder, 'the-public-city'));
    chmodSync(join(folder, 'the-public-city'), 0o755);
    copyFileSync(join(desktop, 'icon/icon.png'), join(folder, 'the-public-city.png'));
  }
  // Readable by every account on the computer, whatever this one's defaults are.
  for (const { full, stat } of walk(folder, productName)) if (!stat.isSymbolicLink()) chmodSync(full, stat.isDirectory() || stat.mode & 0o111 ? 0o755 : 0o644);
  return folder;
}

/** The game is in English. Chromium's menus in 200 other languages are 40 MB nobody would see. */
function trimLanguages(folder, platform) {
  if (platform !== 'darwin') {
    for (const file of readdirSync(join(folder, 'locales'))) if (file !== 'en-US.pak') rmSync(join(folder, 'locales', file));
    return;
  }
  const contents = join(folder, `${productName}.app/Contents`);
  for (const resources of [join(contents, 'Resources'), join(contents, 'Frameworks/Electron Framework.framework/Versions/A/Resources')])
    for (const file of readdirSync(resources)) if (file.endsWith('.lproj') && !/^en(_US)?\.lproj$/.test(file)) rmSync(join(resources, file), { recursive: true });
}

/** Merges the Intel and Apple silicon apps: programs become two-in-one, everything else must match. */
function joinMacApps(intel, apple) {
  const folder = join(work, 'mac-universal', productName);
  rmSync(join(work, 'mac-universal'), { recursive: true, force: true });
  cpSync(apple, folder, { recursive: true, verbatimSymlinks: true });
  for (const { name, stat, full } of walk(intel)) {
    const target = join(folder, name);
    if (!existsSync(target) && !stat.isSymbolicLink()) {
      if (stat.isDirectory()) mkdirSync(target);
      else copyFileSync(full, target);
    } else if (stat.isFile()) {
      const same = readFileSync(full).equals(readFileSync(target));
      if (same) continue;
      if (!isMachO(full)) throw new Error(`The two Mac builds differ in ${name}`);
      const joined = `${target}.joined`;
      if (process.platform === 'darwin') execFileSync('lipo', [full, target, '-create', '-output', joined]);
      else execFileSync(fetchRcodesign(cache), ['macho-universal-create', '-o', joined, full, target], { stdio: 'pipe' });
      chmodSync(joined, 0o755);
      renameSync(joined, target);
    }
  }
  return folder;
}

function isMachO(path) {
  const head = Buffer.alloc(4);
  const file = openSync(path, 'r');
  readSync(file, head, 0, 4, 0);
  closeSync(file);
  return head.readUInt32LE() === 0xfeedfacf || head.readUInt32BE() === 0xcafebabe;
}

/**
 * Apple silicon refuses to run a program with no signature at all, so each app
 * gets an "ad-hoc" one that names nobody. It does not get past Gatekeeper.
 */
function signForLocalUse(app) {
  console.log(`Ad-hoc signing ${basename(app)}`);
  if (process.platform === 'darwin') execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  else execFileSync(fetchRcodesign(cache), ['sign', app], { stdio: 'pipe' });
}
