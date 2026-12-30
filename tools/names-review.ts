/**
 * Writes tools/legacy/names-review.csv: every product's original catalog name next to the
 * name the shop will show, so the owner can review the wording. Run: npm run names-review
 */
import { writeFileSync } from 'node:fs';

import { createCatalogRepository } from '../src/data/catalog/catalogRepository.ts';
import { DISPLAY_NAME_OVERRIDES } from '../src/data/catalog/curation.ts';

const OUTPUT = new URL('./legacy/names-review.csv', import.meta.url);

/** Quotes a CSV field; also neutralises spreadsheet formulas (leading = + - @). */
function field(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const result = await createCatalogRepository().list();
if (!result.ok) {
  console.error(`Catalog is invalid: ${JSON.stringify(result.error)}`);
  process.exit(1);
}

const rows = result.value.map((product) =>
  [
    product.id,
    product.brand,
    product.name,
    product.displayName,
    product.id in DISPLAY_NAME_OVERRIDES ? 'design' : 'automatic',
    product.name === product.displayName ? 'unchanged' : 'changed',
  ]
    .map(field)
    .join(','),
);
writeFileSync(OUTPUT, `${['id,brand,original,display,source,status', ...rows].join('\n')}\n`, 'utf8');
console.log(`Wrote ${String(rows.length)} rows to tools/legacy/names-review.csv`);
