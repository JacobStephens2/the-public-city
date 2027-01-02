import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createGameHandler } from './gameProtocol';

let base: string;
let get: (path: string, init?: RequestInit) => Promise<Response>;

beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), 'game-'));
  mkdirSync(join(base, 'game', 'audio'), { recursive: true });
  writeFileSync(join(base, 'secret.json'), '{}');
  writeFileSync(join(base, 'game', 'index.html'), '<head><script>go()</script></head>');
  writeFileSync(join(base, 'game', 'audio', 'a.mp3'), '0123456789');
  const handle = createGameHandler(join(base, 'game'));
  get = (path, init) => handle(new Request(`app://game${path}`, init));
});
afterAll(() => rmSync(base, { recursive: true }));

describe('app:// protocol', () => {
  it('serves the game with a policy that lets nothing in from outside', async () => {
    const page = await get('/');
    const policy = page.headers.get('Content-Security-Policy') ?? '';
    expect(page.status).toBe(200);
    expect(policy).toContain("default-src 'none'");
    expect(policy).toMatch(/script-src 'self' 'wasm-unsafe-eval' 'sha256-[\w+/=]+'(;|$)/);
    expect(policy).not.toMatch(/https?:|\*|unsafe-eval|script-src[^;]*unsafe-inline/);
  });

  it('serves part of a sound file when asked', async () => {
    const part = await get('/audio/a.mp3', { headers: { Range: 'bytes=2-4' } });
    expect([part.status, await part.text(), part.headers.get('Content-Range')]).toEqual([206, '234', 'bytes 2-4/10']);
    expect((await get('/audio/a.mp3', { headers: { Range: 'bytes=99-' } })).status).toBe(416);
  });

  it('serves nothing outside the game folder, and no server calls', async () => {
    for (const path of ['/../secret.json', '/..%2fsecret.json', '/%2e%2e/secret.json', '/..%5csecret.json', '/api/llm/status', '/missing.png', '/%'])
      expect((await get(path)).status, path).toBe(404);
    expect((await get('/', { method: 'POST' })).status).toBe(404);
  });
});
