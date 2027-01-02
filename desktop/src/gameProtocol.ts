import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';

export const GAME_SCHEME = 'app';
export const GAME_ORIGIN = 'app://game';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.bin': 'application/octet-stream',
};

/**
 * Serves the built game from `root` at app://game/, so `/assets/x.jpg` means
 * what it means on the web. Everything else, including `/api/`, is a 404,
 * which the game already treats as "no server, play offline".
 */
export function createGameHandler(root: string): (request: Request) => Promise<Response> {
  const policy = contentPolicy(readFileSync(join(root, 'index.html'), 'utf8'));

  return async (request) => {
    const url = new URL(request.url);
    if (url.origin !== GAME_ORIGIN && `${url.protocol}//${url.host}` !== GAME_ORIGIN) return new Response(null, { status: 404 });
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 404 });
    const path = resolveInside(root, url.pathname);
    const type = path && TYPES[extname(path)];
    if (!path || !type) return new Response(null, { status: 404 });

    let body: Buffer;
    try {
      body = await readFile(path);
    } catch {
      return new Response(null, { status: 404 });
    }
    const headers: Record<string, string> = {
      'Content-Type': type,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache',
    };
    if (type.startsWith('text/html')) headers['Content-Security-Policy'] = policy;

    // Sound files are asked for in pieces when the player skips around in them.
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    if (!range) return new Response(new Uint8Array(body), { headers });
    const start = Number(range[1]);
    const end = Math.min(range[2] ? Number(range[2]) : body.length - 1, body.length - 1);
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.length}` } });
    headers['Content-Range'] = `bytes ${start}-${end}/${body.length}`;
    return new Response(new Uint8Array(body.subarray(start, end + 1)), { status: 206, headers });
  };
}

function resolveInside(root: string, pathname: string): string | null {
  let name: string;
  try {
    name = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (name.includes('\0') || name.includes('\\')) return null;
  const path = normalize(join(root, name === '/' ? 'index.html' : name));
  return path.startsWith(normalize(root) + sep) ? path : null;
}

/** Only files from the package may run. The one inline script in index.html is allowed by its hash. */
function contentPolicy(html: string): string {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash('sha256').update(code ?? '').digest('base64')}'`,
  );
  return [
    "default-src 'none'",
    // The reader of Laws does its arithmetic in WebAssembly.
    `script-src 'self' 'wasm-unsafe-eval' ${inline.join(' ')}`.trim(),
    "style-src 'self'",
    // React and the map set style attributes; no style element may be injected.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}
