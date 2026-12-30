import type { QuizCopy } from '../../../data/catalog/quizCopy.ts';
import type { Product } from '../../../domain/catalog/types.ts';
import type { LocalizedText, QuizLanguage } from '../../../domain/quiz/content.ts';
import type { QuizResult, RoutineStep } from '../../../domain/quiz/engine.ts';
import { PREGNANCY_HIDDEN_ACTIVES, STRATEGY_OVERRIDES } from '../../../domain/quiz/notes.ts';
import type { PersonaKey, Sensitivity, SkinProfile } from '../../../domain/quiz/profile.ts';
import type { MatchReason } from '../../../domain/quiz/scoring.ts';

/** Quiz text that is not part of the extracted live copy; the Arabic is a draft for the owner to confirm. */
export const EXTRA_COPY: Readonly<Record<'addedToCart' | 'cartFull' | 'maxQty', LocalizedText>> = {
  maxQty: {
    en: 'You already have the maximum of 10 of this item in your cart.',
    ar: 'لديك بالفعل الحد الأقصى وهو 10 من هذا المنتج في سلتك.',
  },
  addedToCart: { en: 'Added to your cart', ar: 'تمت الإضافة إلى السلة' },
  cartFull: {
    en: 'Your cart is full. Remove an item before adding another.',
    ar: 'السلة ممتلئة. أزل منتجًا قبل إضافة منتج آخر.',
  },
};

/** Shown before a language is chosen (the quiz itself failed to load), so English only. */
export const QUIZ_UNAVAILABLE = {
  message: 'The quiz could not load. Please check your connection and try again.',
  retry: 'TRY AGAIN',
} as const;

/** Replaces `{name}` placeholders. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
}

/**
 * One reason shown under a recommended product, in words. `null` when the text table has no entry,
 * or, with a `profile` that is not cleared for retinoids, when it would praise an excluded ingredient.
 */
export function reasonText(
  reason: MatchReason,
  lang: QuizLanguage,
  copy: QuizCopy,
  profile?: SkinProfile,
): string | null {
  switch (reason.code) {
    case 'skinTypeFit': {
      const label = copy.skinTypes[reason.skinType][lang];
      const pattern = copy.reasons[reason.exact ? 'skinTypeExact' : 'skinTypeAll'][lang];
      return fill(pattern, { skin: lang === 'en' ? label.toLowerCase() : label });
    }
    case 'targetsConcern': {
      if (profile?.retinoidSafe === false && PREGNANCY_HIDDEN_ACTIVES.has(reason.active)) {
        return null;
      }
      const active = copy.actives[reason.active]?.[lang];
      return active === undefined
        ? null
        : fill(copy.reasons.targetsConcern[lang], { active, concern: copy.concerns[reason.concern][lang] });
    }
    case 'gentleForSensitive':
      return copy.reasons.gentleForSensitive[lang];
    case 'doubleCleanse':
      return copy.reasons.doubleCleanse[lang];
    case 'pregnancySafeChoice':
      return copy.reasons.pregnancySafeChoice[lang];
    case 'dailySpf':
      return copy.dailySpf[reason.sun][lang];
    case 'slotRole':
      return copy.slotRoles[reason.slot][lang];
  }
}

const OILINESS_LEVEL: Readonly<Record<SkinProfile['skinType'], Sensitivity>> = {
  Dry: 'Low',
  Normal: 'Medium',
  Combination: 'Medium',
  Oily: 'High',
};

const LEVEL_KEY: Readonly<Record<Sensitivity, string>> = { Low: 'low', Medium: 'medium', High: 'high' };

export interface ProfileRow {
  readonly label: string;
  readonly value: string;
}

/** Rows of the "your skin profile" list: skin type, sensitivity, oiliness, hydration, breakouts. */
export function profileRows(
  profile: SkinProfile,
  lang: QuizLanguage,
  copy: QuizCopy,
  strings: Readonly<Record<string, string>>,
): ProfileRow[] {
  const text = (key: string): string => strings[key] ?? '';
  return [
    { label: text('skinTypeRow'), value: copy.skinTypes[profile.skinType][lang] },
    { label: text('sensitivity'), value: text(LEVEL_KEY[profile.sensitivity]) },
    { label: text('oiliness'), value: text(LEVEL_KEY[OILINESS_LEVEL[profile.skinType]]) },
    { label: text('hydration'), value: text(profile.dehydrated ? 'dehydratedYes' : 'dehydratedNo') },
    { label: text('acneRow'), value: copy.acneLevels[profile.acne][lang] },
  ];
}

/** "Main focus" value: primary goal, plus the second goal when there is one. */
export function mainFocus(profile: SkinProfile, lang: QuizLanguage, copy: QuizCopy): string {
  const goals = [profile.primary, ...(profile.secondary === null ? [] : [profile.secondary])];
  return goals.map((goal) => copy.concerns[goal][lang]).join(' + ');
}

/** Strategy paragraph of the persona; very reactive skin gets the extra gentle-actives sentence. */
export function strategyText(result: QuizResult<Product>, lang: QuizLanguage, copy: QuizCopy): string {
  const { profile, persona } = result;
  const pregnancy = !profile.retinoidSafe;
  const dry = profile.skinType === 'Dry';
  const table = (name: keyof typeof STRATEGY_OVERRIDES): LocalizedText | undefined =>
    (STRATEGY_OVERRIDES[name] as Partial<Record<PersonaKey, LocalizedText>>)[persona];
  const override =
    (pregnancy && dry ? table('pregnancyAndDry') : undefined) ?? (pregnancy ? table('pregnancy') : undefined) ?? (dry ? table('dry') : undefined);
  const base = (override ?? copy.strategy[persona])[lang];
  return result.profile.sensitivity === 'High' && result.persona !== 'sensitiveSoul'
    ? `${base} ${copy.strategySensitive[lang]}`
    : base;
}

/**
 * The "why it works" paragraph. ClearPath's sentence is about balancing oil, which contradicts a
 * Dry profile (low oiliness), so it is omitted there.
 */
export function whyItWorksText(result: QuizResult<Product>, lang: QuizLanguage, copy: QuizCopy): string | null {
  return result.persona === 'clearPath' && result.profile.skinType === 'Dry' ? null : copy.whyItWorks[result.persona][lang];
}

/** Every routine step in order: morning, evening, then the weekly treatment. */
export function allSteps(result: QuizResult<Product>): RoutineStep<Product>[] {
  const { AM, PM, weekly } = result.routine;
  return [...AM, ...PM, ...(weekly === null ? [] : [weekly])];
}

/** Recommended products without repeats (a product can serve the morning and evening step). */
export function uniqueProducts(result: QuizResult<Product>): Product[] {
  return [...new Map(allSteps(result).map((step) => [step.product.id, step.product] as const)).values()];
}

/** The up-to-three ingredient families that the routine's steps target the most. */
export function keyActives(result: QuizResult<Product>): string[] {
  const unique = [...new Map(allSteps(result).map((step) => [step.product.id, step] as const)).values()];
  const counts = new Map<string, number>();
  for (const step of unique) {
    for (const reason of step.reasons) {
      if (reason.code === 'targetsConcern' && !(!result.profile.retinoidSafe && PREGNANCY_HIDDEN_ACTIVES.has(reason.active))) {
        counts.set(reason.active, (counts.get(reason.active) ?? 0) + 1);
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tag]) => tag);
}
