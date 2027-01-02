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

function serveStaticFile(
  req: http.IncomingMessage,
  res: http.ServerResponse,
): void {
  const reqUrl = req.url ?? '/';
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

  const stat = fs.statSync(resolved);
  const fileSize = stat.size;
  const ext = path.extname(resolved).toLowerCase();
  res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  if (
    (resolved.includes(`${path.sep}assets${path.sep}`) ||
      resolved.includes(`${path.sep}audio${path.sep}`)) &&
    !resolved.endsWith('index.html')
  ) {
    // The reader of Laws is large, and its name changes whenever it does.
    res.setHeader('Cache-Control', ext === '.bin' ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
  }

  const rangeHeader = req.headers.range;
  if (typeof rangeHeader === 'string' && fileSize > 0) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match && (match[1] || match[2])) {
      let start: number;
      let end: number;
      if (!match[1]) {
        const suffixLen = Number.parseInt(match[2], 10);
        start = Math.max(0, fileSize - suffixLen);
        end = fileSize - 1;
      } else {
        start = Number.parseInt(match[1], 10);
        end = match[2]
          ? Math.min(fileSize - 1, Number.parseInt(match[2], 10))
          : fileSize - 1;
      }

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        start >= fileSize ||
        start > end
      ) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        res.end();
        return;
      }

      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(resolved, { start, end }).pipe(res);
      return;
    }
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(fileSize));
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(resolved).pipe(res);
}

const apiMiddleware = createApiMiddleware();

const server = http.createServer((req, res) => {
  void apiMiddleware(req, res, () => {
    serveStaticFile(req, res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`The Public City production server listening on http://${HOST}:${PORT}`);
});
