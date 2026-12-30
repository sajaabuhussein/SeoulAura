/**
 * Renders the approved design files (`*.dc.html` templates that need a missing runtime) into
 * plain HTML a browser can open, for the visual comparison in `tests/visual`.
 *
 *   node tools/design-render/render.mjs [designRefDir]
 *
 * What it does, per page: moves the `<helmet>` block into `<head>`, replaces the Google Fonts
 * link with the same @fontsource files the app uses (inlined, so the page works from file://),
 * fills the `{{...}}` placeholders by running the file's own script, drops the click handlers,
 * points `/_blob/<id>` photos at the `imgdl` files, applies the documented text deltas, and
 * appends a small script that tags the top-level sections with `data-vs` (same names the app
 * uses). Output: tools/design-render/out/<Page>.html (git-ignored). No dependencies.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const designRef = resolve(process.argv[2] ?? join(root, '../.claude/specs/seoulaura-design-ref'));
const outDir = join(here, 'out');

/** Font files: [package, weight]. Same set the app imports in styles/index.css. */
const FONTS = [
  ['rozha-one', 400],
  ['pinyon-script', 400],
  ['montserrat', 400],
  ['montserrat', 500],
  ['montserrat', 600],
  ['montserrat', 700],
];
const FAMILY = { 'rozha-one': 'Rozha One', 'pinyon-script': 'Pinyon Script', montserrat: 'Montserrat' };

/**
 * Differences between the design text and what the shop must say. Applied to the design so the
 * comparison measures layout, not wording. Each is a decision recorded in the spec:
 *  - Q1: returns are 7 days (design says 30);
 *  - C2: the quiz promo does not promise "4 steps" (engine returns a morning and evening routine);
 *  - the footer year follows the build year.
 */
const TEXT_DELTAS = [
  [/30-day returns/gi, (m) => (m[0] === '3' ? '7-day returns' : m)],
  ['personalized 4-step routine', 'personalized morning and evening routine'],
  ['© 2026 Seoul Aura', `© ${new Date().getFullYear()} Seoul Aura`],
];

/** Section name -> selector, relative to the page wrapper (`body > div`). Mirrors `data-vs` in the app. */
const SECTIONS = {
  Home: [
    ['announce', ':scope > div:nth-child(1)'],
    ['header', ':scope > header'],
    ['hero', ':scope > section:nth-of-type(1)'],
    ['why', ':scope > section:nth-of-type(2)'],
    ['bestsellers', ':scope > section:nth-of-type(3)'],
    ['quiz', ':scope > section:nth-of-type(4)'],
    ['brands', ':scope > section:nth-of-type(5)'],
    ['reviews', ':scope > section:nth-of-type(6)'],
    ['order', ':scope > section:nth-of-type(7)'],
    ['footer', ':scope > footer'],
  ],
  Shop: [
    ['announce', ':scope > div:nth-child(1)'],
    ['header', ':scope > header'],
    ['hero', ':scope > section'],
    ['filters', ':scope > div:nth-child(4) > aside'],
    ['toolbar', ':scope > div:nth-child(4) > div > div:nth-child(1)'],
    ['grid', ':scope > div:nth-child(4) > div > div:nth-child(2)'],
    ['pagination', ':scope > div:nth-child(4) > div > nav'],
    ['footer', ':scope > footer'],
  ],
  Product: [
    ['announce', ':scope > div:nth-child(1)'],
    ['header', ':scope > header'],
    ['breadcrumb', ':scope > div:nth-child(3)'],
    ['image', ':scope > section:nth-of-type(1) > div:nth-child(1)'],
    ['info', ':scope > section:nth-of-type(1) > div:nth-child(2)'],
    ['routine', ':scope > section:nth-of-type(2)'],
    ['footer', ':scope > footer'],
  ],
};

function fontCss() {
  return FONTS.map(([pkg, weight]) => {
    const file = join(root, 'node_modules/@fontsource', pkg, 'files', `${pkg}-latin-${weight}-normal.woff2`);
    const data = readFileSync(file).toString('base64');
    return `@font-face{font-family:'${FAMILY[pkg]}';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${data}) format('woff2')}`;
  }).join('\n');
}

/** Runs the template's own `renderVals()` to get the values for the `{{...}}` placeholders. */
function templateValues(scriptSource) {
  const context = vm.createContext({});
  const prelude = 'class DCLogic { constructor(props) { this.props = props; this.state = {}; } setState() {} }';
  vm.runInContext(`${prelude}\n${scriptSource}\nglobalThis.__vals = new Component({}).renderVals();`, context);
  return vm.runInContext('__vals', context);
}

function render(name, imageMap) {
  const source = readFileSync(join(designRef, 'site', `${name}.dc.html`), 'utf8');
  const scriptMatch = /<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/.exec(source);
  const vals = scriptMatch ? templateValues(scriptMatch[1]) : {};
  const helmet = /<helmet>([\s\S]*?)<\/helmet>/.exec(source)?.[1] ?? '';
  const helmetStyles = [...helmet.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');

  let body = source
    .slice(source.indexOf('<x-dc>') + '<x-dc>'.length, source.indexOf('</x-dc>'))
    .replace(/<helmet>[\s\S]*?<\/helmet>/, '')
    .replace(/ onClick="\{\{[^}]*\}\}"/g, '');
  for (const [key, value] of Object.entries(vals)) {
    if (typeof value === 'string' || typeof value === 'number') {
      body = body.replaceAll(`{{${key}}}`, String(value).replaceAll('&', '&amp;'));
    }
  }
  const leftover = body.match(/\{\{[^}]*\}\}/g);
  if (leftover) throw new Error(`${name}: unfilled placeholders ${[...new Set(leftover)].join(', ')}`);

  body = body.replace(/\/_blob\/[0-9a-f]+/g, (id) => {
    const file = imageMap[id];
    if (!file) throw new Error(`${name}: no image for ${id}`);
    return pathToFileURL(join(designRef, file)).href;
  });
  for (const [from, to] of TEXT_DELTAS) body = body.replace(from, to);

  const tagScript = `(() => { const w = document.querySelector('body > div'); for (const [n, s] of ${JSON.stringify(SECTIONS[name])}) { const e = w.querySelector(s); if (e) e.setAttribute('data-vs', n); } })();`;
  const html = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Design: ${name}</title>\n<style>${fontCss()}</style>\n<style>${helmetStyles}</style></head>\n<body>${body}\n<script>${tagScript}</script></body></html>\n`;
  writeFileSync(join(outDir, `${name}.html`), html);
  return SECTIONS[name].length;
}

mkdirSync(outDir, { recursive: true });
const imageMap = JSON.parse(readFileSync(join(designRef, 'image-map.json'), 'utf8'));
for (const name of Object.keys(SECTIONS)) {
  console.log(`${name}: ${String(render(name, imageMap))} sections tagged -> out/${name}.html`);
}
