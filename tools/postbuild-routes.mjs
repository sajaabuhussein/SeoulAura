/**
 * Post-build step for GitHub Pages (no rewrites there): copies the built index.html to
 * dist/<route>/index.html for every known route and every product, so deep links answer 200,
 * writes dist/404.html (the same app; the router renders NotFound), and injects the CSP meta (D16)
 * into the built pages only, so dev and the visual build are unaffected.
 *
 *   node tools/postbuild-routes.mjs [distDir]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildCsp } from './csp.ts';
import { PARAM_ROUTE_PREFIXES, SAFE_ID, STATIC_ROUTES } from './static-routes.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(process.argv[2] ?? join(root, 'dist'));

const CSP = buildCsp();

const indexPath = join(dist, 'index.html');
let html = readFileSync(indexPath, 'utf8');
// An existing policy is replaced, never kept: a stale one could be looser than the generated one.
html = html.replace(/\s*<meta\s+http-equiv="Content-Security-Policy"[^>]*>/gi, '');
const meta = `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`;
// Right after <meta charset>, so it precedes every script and stylesheet.
html = html.replace(/(<meta charset="[^"]*"\s*\/?>)/i, `$1\n    ${meta}`);
if (!html.includes(meta)) throw new Error('postbuild: <meta charset> not found in index.html');
writeFileSync(indexPath, html);

const products = JSON.parse(readFileSync(join(root, 'src/data/catalog/products.json'), 'utf8'));
const ids = products.map((p) => p.id);
for (const id of ids) {
  if (typeof id !== 'string' || !SAFE_ID.test(id)) throw new Error(`postbuild: unsafe product id ${JSON.stringify(id)}`);
}

const routes = [...STATIC_ROUTES.filter((r) => r !== ''), ...PARAM_ROUTE_PREFIXES.flatMap((p) => ids.map((id) => `${p}/${id}`))];
for (const route of routes) {
  const dir = join(dist, ...route.split('/'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}
writeFileSync(join(dist, '404.html'), html);
console.log(`postbuild: ${String(routes.length)} route pages + 404.html in ${dist}`);
