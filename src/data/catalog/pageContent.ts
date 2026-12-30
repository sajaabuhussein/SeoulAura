import { err, ok, type Result } from '../../domain/result.ts';
import { isRecord } from '../storage/validate.ts';
import type { Claims } from './claims.ts';
import pagesJson from './pages.json' with { type: 'json' };

/** A titled block of an information page. */
export interface InfoSection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly bullets: readonly string[];
}

export interface Faq {
  readonly question: string;
  readonly answer: string;
}

export interface AboutContent {
  readonly intro: string;
  readonly mission: string;
  /** Statistics the owner has confirmed; unconfirmed ones are absent. */
  readonly stats: readonly { readonly value: string; readonly label: string }[];
}

export interface BrandsContent {
  readonly intro: string;
}

/** Text of the informational pages, taken from the live site and filtered through the claims config. */
export interface PageContent {
  readonly brands: BrandsContent;
  readonly about: AboutContent;
  readonly shipping: readonly InfoSection[];
  readonly returns: readonly InfoSection[];
  readonly faqs: readonly Faq[];
  readonly contactIntro: string;
  readonly location: string;
}

interface Fragment {
  readonly tag: string;
  readonly text: string;
}

const BORN_IN_SEOUL = 'Born in the heart of Seoul, ';
const TESTED_BY_EXPERTS = ' Every product in our collection is hand-picked and tested by our experts.';
const QUIZ_ON_HOME_PAGE = 'taking our Skin Analysis Quiz on the home page!';
const QUIZ_FAQ_REPLACEMENT = 'taking our skin quiz!';
const SKIP_LABELS: ReadonlySet<string> = new Set(['Shipping Policy', 'Returns & Exchanges', 'Contact Us']);

function fragmentsOf(raw: unknown): Fragment[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap((entry: unknown) =>
    isRecord(entry) && typeof entry.tag === 'string' && typeof entry.text === 'string'
      ? [{ tag: entry.tag, text: entry.text }]
      : [],
  );
}

/** Groups `h3` headings with the `p`/`li` fragments that follow them. */
function sectionsOf(fragments: readonly Fragment[]): InfoSection[] {
  const sections: { heading: string; paragraphs: string[]; bullets: string[] }[] = [];
  for (const fragment of fragments) {
    if (fragment.tag === 'h3') {
      sections.push({ heading: fragment.text, paragraphs: [], bullets: [] });
    } else if (SKIP_LABELS.has(fragment.text)) {
      continue;
    } else {
      const current = sections[sections.length - 1];
      if (current === undefined) {
        continue;
      }
      (fragment.tag === 'li' ? current.bullets : current.paragraphs).push(fragment.text);
    }
  }
  return sections;
}

function textStartingWith(fragments: readonly Fragment[], start: string): string | undefined {
  return fragments.find((fragment) => fragment.text.startsWith(start))?.text;
}

function parseFaqs(raw: unknown): Faq[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap((entry: unknown) =>
    isRecord(entry) && typeof entry.q === 'string' && typeof entry.a === 'string'
      ? [{ question: entry.q, answer: entry.a }]
      : [],
  );
}

/**
 * Builds the informational page text. Unconfirmed claims (see `claims.ts`) are removed here so
 * the sentences around them still read naturally; `invalid_data` means the extracted JSON no
 * longer has the expected shape.
 */
export function buildPageContent(claims: Claims, source: unknown = pagesJson): Result<PageContent, string> {
  if (!isRecord(source)) {
    return err('pages data is not an object');
  }
  const brandsText = fragmentsOf(source.brands);
  const aboutText = fragmentsOf(source.about);
  const contactText = fragmentsOf(source.contact);

  const brandsIntro = textStartingWith(brandsText, 'Discover the most innovative');
  let intro = textStartingWith(aboutText, 'Born in the heart of Seoul');
  let mission = textStartingWith(aboutText, 'Our mission');
  const authenticLabel = textStartingWith(aboutText, 'Authentic Products');
  const happyLabel = textStartingWith(aboutText, 'Happy Customers');
  const contactIntro = textStartingWith(contactText, 'Have a question');
  const location = textStartingWith(contactText, 'NBC-');
  if (
    brandsIntro === undefined ||
    intro === undefined ||
    mission === undefined ||
    authenticLabel === undefined ||
    happyLabel === undefined ||
    contactIntro === undefined ||
    location === undefined
  ) {
    return err('a page text is missing from pages.json');
  }
  if (!claims.bornInSeoul) {
    intro = intro.replace(BORN_IN_SEOUL, '');
  }
  if (!claims.testedByExperts) {
    mission = mission.replace(TESTED_BY_EXPERTS, '');
  }

  const faqs = parseFaqs(source.faqs).map((faq) => ({
    question: faq.question,
    // The quiz is its own page now, no longer a section of the home page.
    answer: faq.answer.replace(QUIZ_ON_HOME_PAGE, QUIZ_FAQ_REPLACEMENT),
  }));
  const shipping = sectionsOf(fragmentsOf(source.shipping));
  const returns = sectionsOf(fragmentsOf(source.returns));
  if (faqs.length === 0 || shipping.length === 0 || returns.length === 0) {
    return err('shipping, returns or FAQ text is missing from pages.json');
  }
  return ok({
    brands: { intro: brandsIntro },
    about: {
      intro,
      mission,
      stats: [
        { value: '100%', label: authenticLabel },
        ...(claims.happyCustomersStat ? [{ value: '50+', label: happyLabel }] : []),
      ],
    },
    shipping,
    returns,
    faqs,
    contactIntro,
    location,
  });
}
