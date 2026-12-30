/** Brand names the catalog data abbreviates in product names (brand name -> prefixes). */
const BRAND_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'VT Cosmetics': ['VT'],
};

/** Words kept lower-case inside a title (never the first word). */
const SMALL_WORDS = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);

/** Tokens that stay upper-case: SPF50+, PA++++, NAD+, PDRN, AHA, BHA, PHA, TXA, AGE-R and similar. */
const KEEP_UPPER = /^(?:SPF\d*\+*|PA\+{1,4}|NAD\+?|PDRN|AHA|BHA|PHA|TXA|AGE-R|HPR|PPM|NMN|UV)$/;

/** Size tokens such as 50ML, 15g or 16EA, always written in lower case. */
const UNIT = /^(\d+(?:\.\d+)?)(?:ml|g|ea|oz)$/i;
const UNIT_WITH_GAP = /(\d)\s+(ml|g|ea|oz)\b/gi;
const OPENERS = new Set(['(', '"', "'", '\u201c']);
const CLOSERS = new Set([')', '"', "'", ',', ':', ';', '.', '!', '\u201d']);

const isAlnum = (char: string): boolean => /[a-z0-9]/i.test(char);
const hasLetter = (text: string): boolean => /[a-z]/i.test(text);
const hasLower = (text: string): boolean => /[a-z]/.test(text);
const hasUpper = (text: string): boolean => /[A-Z]/.test(text);

/** Splits a word into leading punctuation, the word itself and trailing punctuation. */
function splitWrapping(word: string): [string, string, string] {
  let start = 0;
  while (start < word.length && OPENERS.has(word.charAt(start))) {
    start += 1;
  }
  let end = word.length;
  while (end > start && CLOSERS.has(word.charAt(end - 1))) {
    end -= 1;
  }
  return [word.slice(0, start), word.slice(start, end), word.slice(end)];
}

/** Removes a leading brand (matched ignoring case, spaces and dots) from a product name. */
function stripBrandPrefix(name: string, brand: string): string {
  for (const candidate of [brand, ...(BRAND_ALIASES[brand] ?? [])]) {
    const target = candidate.replace(/[^a-z0-9]/gi, '').toLowerCase();
    let matched = 0;
    let index = 0;
    while (index < name.length && matched < target.length) {
      const char = name.charAt(index);
      if (isAlnum(char)) {
        if (char.toLowerCase() !== target.charAt(matched)) {
          break;
        }
        matched += 1;
      }
      index += 1;
    }
    const wholeWord = index >= name.length || !isAlnum(name.charAt(index));
    if (matched === target.length && wholeWord) {
      const rest = name.slice(index).replace(/^[\s.:,-]+/, '');
      if (rest !== '') {
        return rest;
      }
    }
  }
  return name;
}

/** Most letter-bearing words are upper case, so the name is "shouting" and needs full title-casing. */
function isShouting(words: readonly string[]): boolean {
  const lettered = words.filter((word) => (word.match(/[a-z]/gi) ?? []).length >= 2);
  const upper = lettered.filter((word) => !hasLower(word));
  return lettered.length > 0 && upper.length / lettered.length >= 0.6;
}

const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

/** Cases one word core (no wrapping punctuation). */
function caseCore(core: string, shouting: boolean, isFirst: boolean): string {
  if (KEEP_UPPER.test(core)) {
    return core;
  }
  if (UNIT.test(core)) {
    return core.toLowerCase();
  }
  if (core.includes('/') || core.includes('-')) {
    return core
      .split(/([/-])/)
      .map((part) => (part === '/' || part === '-' ? part : caseCore(part, shouting, true)))
      .join('');
  }
  const needsCase = shouting ? hasLetter(core) && !hasLower(core) : hasLetter(core) && !hasUpper(core);
  if (!needsCase) {
    return core;
  }
  const lower = core.toLowerCase();
  return !isFirst && SMALL_WORDS.has(lower) ? lower : capitalise(core);
}

/**
 * Turns a catalog name into the name shown under the brand eyebrow: brand prefix removed
 * ("Dr.Althea" and "Dr. Althea" alike), SHOUTING names title-cased, lower-case words
 * capitalised, tokens like SPF50+ / PA++++ / NAD+ / PDRN kept upper-case and sizes written
 * as `50ml`. Names that are only the brand are kept whole.
 */
export function normalizeDisplayName(name: string, brand: string): string {
  const stripped = stripBrandPrefix(name.trim().replace(/\s+/g, ' '), brand);
  const words = stripped.split(' ');
  const shouting = isShouting(words);
  const cased = words.map((word, position) => {
    const [open, core, close] = splitWrapping(word);
    return open + caseCore(core, shouting, position === 0) + close;
  });
  return cased.join(' ').replace(UNIT_WITH_GAP, (_match, digit: string, unit: string) => digit + unit.toLowerCase());
}

/**
 * Short public form of a reviewer's name: first name plus last initial ("Min-ji Kim" becomes
 * "Min-ji K."); a single name or an existing initial is kept.
 */
export function formatReviewAuthor(user: string): string {
  const name = user.trim().replace(/\s+/g, ' ');
  const lastSpace = name.lastIndexOf(' ');
  if (lastSpace < 0) {
    return name;
  }
  return `${name.slice(0, name.indexOf(' '))} ${name.charAt(lastSpace + 1).toUpperCase()}.`;
}
