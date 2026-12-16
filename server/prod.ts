import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createApiMiddleware } from '../src/server/apiMiddleware';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '127.0.0.1';
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.json': 'application/json; charset=utf-8',
};

function serveStaticFile(reqUrl: string, res: http.ServerResponse): void {
  const rawPath = (reqUrl.split('?')[0] || '/').replace(/^\/+/, '');
  const candidateRel = rawPath === '' ? 'index.html' : rawPath;
  let resolved = path.resolve(DIST_DIR, candidateRel);

  if (!resolved.startsWith(DIST_DIR + path.sep) && resolved !== path.join(DIST_DIR, 'index.html')) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    resolved = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(resolved)) {
    res.statusCode = 404;
    res.end('Build not found. Run npm run build:all first.');
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
  if (resolved.includes(`${path.sep}assets${path.sep}`) && !resolved.endsWith('index.html')) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
  fs.createReadStream(resolved).pipe(res);
}

const apiMiddleware = createApiMiddleware();

const server = http.createServer((req, res) => {
  void apiMiddleware(req, res, () => {
    serveStaticFile(req.url ?? '/', res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`The Public City production server listening on http://${HOST}:${PORT}`);
});
