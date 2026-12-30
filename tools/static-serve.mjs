/**
 * Zero-dependency static server that mimics GitHub Pages for the built site: `/SeoulAura/`
 * maps to the dist folder, directories serve their index.html (with the trailing-slash
 * redirect), unknown paths answer 404 with dist/404.html. Binds to 127.0.0.1 only.
 *
 *   node tools/static-serve.mjs [--dir dist] [--port 4173]
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = '/SeoulAura/';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : fallback;
}

const rootDir = resolve(arg('dir', join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')));
const port = Number(arg('port', '4173'));

/** Resolves a URL path below the site base to a file path inside rootDir, or null if unsafe. */
export function resolveSafe(rootPath, rel) {
  if (rel.includes('\0') || rel.includes('\\')) return null;
  if (rel.split('/').some((seg) => seg === '..' || seg.startsWith('.'))) return null;
  const file = resolve(rootPath, rel);
  return file === rootPath || file.startsWith(rootPath + sep) ? file : null;
}

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function isDir(path) {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

function send(res, status, type, body, extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(body);
}

async function sendNotFound(res) {
  const page = join(rootDir, '404.html');
  if (await isFile(page)) return send(res, 404, TYPES['.html'], await readFile(page));
  return send(res, 404, 'text/plain; charset=utf-8', 'Not found');
}

const server = createServer((req, res) => {
  void (async () => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain', 'Method not allowed', { Allow: 'GET, HEAD' });
    let url;
    let pathname;
    try {
      url = new URL(req.url ?? '/', 'http://127.0.0.1');
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return send(res, 400, 'text/plain', 'Bad request');
    }
    if (pathname === '/' || pathname === '/SeoulAura') {
      return send(res, 302, 'text/plain', '', { Location: BASE });
    }
    if (!pathname.startsWith(BASE)) return sendNotFound(res);
    const rel = pathname.slice(BASE.length);
    const file = resolveSafe(rootDir, rel);
    if (file === null) return send(res, 403, 'text/plain', 'Forbidden');
    if (await isDir(file)) {
      if (!pathname.endsWith('/')) return send(res, 301, 'text/plain', '', { Location: `${pathname}/${url.search}` });
      const index = join(file, 'index.html');
      if (await isFile(index)) return send(res, 200, TYPES['.html'], await readFile(index));
      return sendNotFound(res);
    }
    if (await isFile(file)) {
      return send(res, 200, TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', await readFile(file));
    }
    return sendNotFound(res);
  })().catch(() => {
    if (!res.headersSent) send(res, 500, 'text/plain', 'Server error');
  });
});

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(port, '127.0.0.1', () => {
    console.log(`Serving ${rootDir} at http://127.0.0.1:${String(port)}${BASE}`);
  });
}
