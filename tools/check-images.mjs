/**
 * Image health report: requests every product image URL (HEAD first, GET with a
 * Range header when HEAD is refused) and writes tools/image-report.json (git-ignored) plus a
 * summary on stdout. Statuses:
 *   ok       2xx with an image content type
 *   broken   404/410, other 4xx/5xx on GET, DNS failure, a 2xx that is not an image, or a redirect to a
 *            host the Content-Security-Policy blocks
 *   unknown  blocked or flaky (401/403/429, timeouts, network errors): the browser may still load it
 *
 *   node tools/check-images.mjs [--concurrency 8] [--timeout 10000]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { imageHosts } from './csp.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = (name) => JSON.parse(readFileSync(join(root, 'src/data/catalog', name), 'utf8'));

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  const n = i >= 0 ? Number(process.argv[i + 1]) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const CONCURRENCY = arg('concurrency', 8);
const TIMEOUT_MS = arg('timeout', 10_000);
const ALLOWED_HOSTS = new Set(imageHosts());
// Generic browser-like agent: no personal details, and no request is sent to anything but the image URL.
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; image-health-check)',
  Accept: 'image/*,*/*;q=0.5',
};

async function request(url, method) {
  const headers = method === 'GET' ? { ...HEADERS, Range: 'bytes=0-0' } : HEADERS;
  const res = await fetch(url, {
    method,
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  void res.body?.cancel();
  return res;
}

/** Maps an HTTP answer to a verdict. A refused request is unknown, never broken. */
function judge(res) {
  if (res.ok) {
    const type = res.headers.get('content-type') ?? '';
    return /^image\//i.test(type) || type === '' || /octet-stream/i.test(type) ? 'ok' : 'broken';
  }
  if ([401, 403, 405, 406, 429, 451].includes(res.status)) return 'unknown';
  if (res.status === 404 || res.status === 410) return 'broken';
  return res.status >= 500 ? 'unknown' : 'broken';
}

async function check(url) {
  try {
    let res = await request(url, 'HEAD');
    // Many CDNs refuse or mishandle HEAD; retry with a one-byte GET before judging.
    if (!res.ok) res = await request(url, 'GET');
    const final = new URL(res.url);
    if (final.protocol !== 'https:' || !ALLOWED_HOSTS.has(final.host)) {
      return { status: 'broken', http: res.status, error: `redirects to blocked ${final.origin}` };
    }
    return { status: judge(res), http: res.status };
  } catch (error) {
    const code = error?.cause?.code ?? error?.name ?? 'error';
    return { status: code === 'ENOTFOUND' ? 'broken' : 'unknown', http: null, error: String(code) };
  }
}

const targets = catalog('products.json')
  .map((p) => ({ kind: 'product', id: p.id, url: p.image }))
  .filter((t) => typeof t.url === 'string' && t.url.startsWith('https://'));

const results = new Array(targets.length);
let next = 0;
async function worker() {
  while (next < targets.length) {
    const i = next++;
    const t = targets[i];
    results[i] = { ...t, host: new URL(t.url).host, ...(await check(t.url)) };
  }
}
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, targets.length) }, worker));

writeFileSync(join(root, 'tools/image-report.json'), `${JSON.stringify(results, null, 2)}\n`);
const count = (s) => results.filter((r) => r.status === s).length;
console.log(
  `checked ${String(results.length)}: ok ${String(count('ok'))}, broken ${String(count('broken'))}, unknown ${String(count('unknown'))}`,
);
for (const status of ['broken', 'unknown']) {
  for (const r of results.filter((x) => x.status === status)) {
    console.log(`${status}\t${r.kind}\t${r.id}\t${r.host}\t${String(r.error ?? r.http)}`);
  }
}
