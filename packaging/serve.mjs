#!/usr/bin/env node
/**
 * Airwave's static server. Zero dependencies on purpose: this runs as a
 * long-lived user service, so it should not break when node_modules changes
 * or the source tree moves.
 *
 *   AIRWAVE_ROOT  directory to serve   (default: ./web next to this file)
 *   AIRWAVE_PORT  port to listen on    (default: 7577)
 *   AIRWAVE_HOST  bind address         (default: 127.0.0.1 — loopback only)
 */

import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(process.env.AIRWAVE_ROOT || join(HERE, 'web'));
const PORT = Number(process.env.AIRWAVE_PORT || 7577);
const HOST = process.env.AIRWAVE_HOST || '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

/** Resolve a URL path inside ROOT, refusing anything that escapes it. */
function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  const rel = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
  const full = resolve(join(ROOT, rel));
  if (full !== ROOT && !full.startsWith(ROOT + '/')) return null;
  return full;
}

async function resolveFile(urlPath) {
  const p = safePath(urlPath);
  if (!p) return null;
  try {
    const s = await stat(p);
    if (s.isDirectory()) {
      const index = join(p, 'index.html');
      const si = await stat(index);
      return si.isFile() ? { path: index, size: si.size, mtime: si.mtime } : null;
    }
    return { path: p, size: s.size, mtime: s.mtime };
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }

  // Airwave keeps its routes in memory, so any unknown path is still the app
  // shell — never a 404 the user has to understand.
  let file = await resolveFile(req.url || '/');
  if (!file) file = await resolveFile('/index.html');
  if (!file) {
    res.writeHead(500, { 'Content-Type': 'text/plain' }).end('Airwave build not found in ' + ROOT);
    return;
  }

  const ext = extname(file.path).toLowerCase();
  const immutable = file.path.includes('/assets/'); // vite writes content-hashed names
  const etag = `W/"${file.size}-${Math.floor(file.mtime.getTime())}"`;

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag }).end();
    return;
  }

  res.writeHead(200, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Content-Length': file.size,
    ETag: etag,
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(file.path).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Airwave serving ${ROOT} on http://${HOST}:${PORT}/`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => server.close(() => process.exit(0)));
}
