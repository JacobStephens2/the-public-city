import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
export const ELECTRON_VERSION = require('electron/package.json').version;

/**
 * Fetches Electron's official release zips into `cache` and checks each one
 * against two lists: SHASUMS256.txt from the same GitHub release, and the list
 * inside the `electron` npm package, which package-lock.json pins.
 */
export function fetchElectron(cache, platformArchs) {
  const release = `https://github.com/electron/electron/releases/download/v${ELECTRON_VERSION}`;
  mkdirSync(cache, { recursive: true });
  const sums = join(cache, `SHASUMS256-${ELECTRON_VERSION}.txt`);
  download(`${release}/SHASUMS256.txt`, sums);
  const published = new Map(readFileSync(sums, 'utf8').trim().split('\n').map((line) => line.trim().split(/ \*?/).reverse()));
  const pinned = require('electron/checksums.json');
  for (const name of platformArchs) {
    const file = `electron-v${ELECTRON_VERSION}-${name}.zip`;
    if (!published.has(file) || published.get(file) !== pinned[file]) throw new Error(`The two checksum lists disagree about ${file}`);
    download(`${release}/${file}`, join(cache, file), pinned[file]);
  }
}

const RCODESIGN = {
  name: 'apple-codesign-0.29.0-x86_64-unknown-linux-musl',
  sha256: 'dbe85cedd8ee4217b64e9a0e4c2aef92ab8bcaaa41f20bde99781ff02e600002',
};

/** An open-source copy of Apple's `codesign`, so Mac builds can be made on Linux. */
export function fetchRcodesign(cache) {
  if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('Build the Mac version on Linux x64, or on a Mac.');
  const program = join(cache, RCODESIGN.name, 'rcodesign');
  if (existsSync(program)) return program;
  mkdirSync(cache, { recursive: true });
  const archive = join(cache, `${RCODESIGN.name}.tar.gz`);
  download(`https://github.com/indygreg/apple-platform-rs/releases/download/apple-codesign%2F0.29.0/${RCODESIGN.name}.tar.gz`, archive, RCODESIGN.sha256);
  execFileSync('tar', ['xzf', archive, '-C', cache]);
  chmodSync(program, 0o755);
  return program;
}

function download(url, path, sha256) {
  if (!existsSync(path)) {
    console.log(`Downloading ${url}`);
    execFileSync('curl', ['-fsSL', '--retry', '3', '-o', `${path}.part`, url], { stdio: ['ignore', 'inherit', 'inherit'] });
    renameSync(`${path}.part`, path);
  }
  if (!sha256) return;
  const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (actual !== sha256) throw new Error(`${path} does not match its published checksum. Delete it and try again.`);
}
