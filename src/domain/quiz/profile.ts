import type { GoalId, QuizAnswers } from './questions.ts';

export type SkinTypeLabel = 'Dry' | 'Normal' | 'Combination' | 'Oily';
export type Sensitivity = 'Low' | 'Medium' | 'High';
export type AcneLevel = 'None' | 'Occasional' | 'Active';
/** Strongest retinoid / vitamin C the visitor says they have tolerated before. */
export type StrengthCeiling = 'gentle' | 'moderate' | 'strong';
export type SunExposure = QuizAnswers['sun'];

export type PersonaKey = 'sensitiveSoul' | 'glowSeeker' | 'clearPath' | 'youthGuardian' | 'barrierBuilder';

/** What the answers say about the visitor's skin; the single input of every routine rule. */
export interface SkinProfile {
  readonly skinType: SkinTypeLabel;
  readonly dehydrated: boolean;
  readonly sensitivity: Sensitivity;
  readonly acne: AcneLevel;
  readonly primary: GoalId;
  readonly secondary: GoalId | null;
  readonly sunExposure: SunExposure;
  readonly strengthCeiling: StrengthCeiling;
  /** True only for an explicit "no" to pregnancy; "yes" and "prefer not to say" both mean false. */
  readonly retinoidSafe: boolean;
}

const SKIN_TYPE_BY_OIL: Readonly<Record<QuizAnswers['oil'], SkinTypeLabel>> = {
  tight_flaky: 'Dry',
  comfortable: 'Normal',
  tzone: 'Combination',
  shiny_all: 'Oily',
};

const SENSITIVITY_BY_REACTIVITY: Readonly<Record<QuizAnswers['reactivity'], Sensitivity>> = {
  very_easily: 'High',
  new_products: 'Medium',
  rarely: 'Low',
};

const ACNE_BY_BREAKOUTS: Readonly<Record<QuizAnswers['breakouts'], AcneLevel>> = {
  constant: 'Active',
  occasional: 'Occasional',
  rarely: 'None',
};

const CEILING_BY_EXPERIENCE: Readonly<Record<QuizAnswers['experience'], StrengthCeiling>> = {
  never: 'gentle',
  occasionally: 'moderate',
  regularly: 'strong',
};

const PERSONA_BY_GOAL: Readonly<Record<GoalId, PersonaKey>> = {
  breakouts: 'clearPath',
  pores_texture: 'clearPath',
  dark_spots: 'glowSeeker',
  dullness: 'glowSeeker',
  fine_lines: 'youthGuardian',
  dryness_barrier: 'barrierBuilder',
  redness: 'sensitiveSoul',
};

/** Turns validated answers into the skin profile. */
export function buildProfile(answers: QuizAnswers): SkinProfile {
  const skinType = SKIN_TYPE_BY_OIL[answers.oil];
  const tightAfterCleansing = answers.hydration === 'tight_fast' || answers.hydration === 'slightly_tight';
  return {
    skinType,
    // Dry skin is already treated as needing moisture, so "dehydrated" only adds to the other types.
    dehydrated: tightAfterCleansing && skinType !== 'Dry',
    sensitivity: SENSITIVITY_BY_REACTIVITY[answers.reactivity],
    acne: ACNE_BY_BREAKOUTS[answers.breakouts],
    primary: answers.primary,
    secondary: answers.secondary === 'none' ? null : answers.secondary,
    sunExposure: answers.sun,
    strengthCeiling: CEILING_BY_EXPERIENCE[answers.experience],
    retinoidSafe: answers.pregnancy === 'no',
  };
}

/** The persona that follows the first goal. */
export function personaFor(profile: SkinProfile): PersonaKey {
  return PERSONA_BY_GOAL[profile.primary];
}

/** Concerns implied by the profile on top of the stated goals (active acne, high sensitivity). */
export function impliedConcerns(profile: SkinProfile): GoalId[] {
  const concerns: GoalId[] = [];
  if (profile.acne === 'Active') {
    concerns.push('breakouts');
  }
  if (profile.sensitivity === 'High') {
    concerns.push('redness');
  }
  return concerns;
}

const MAX_CONFIDENCE = 95;
const MIN_CONFIDENCE = 40;
const PENALTY_PER_UNEXPLAINED_STEP = 3;

/** Answer combinations that contradict each other, each lowering confidence. */
const CONTRADICTIONS: readonly { readonly penalty: number; readonly applies: (answers: QuizAnswers) => boolean }[] = [
  { penalty: 15, applies: (a) => a.oil === 'tight_flaky' && a.hydration === 'never_tight' },
  { penalty: 15, applies: (a) => a.primary === 'redness' && a.reactivity === 'rarely' },
  { penalty: 15, applies: (a) => a.primary === 'breakouts' && a.breakouts === 'rarely' },
  { penalty: 10, applies: (a) => a.primary === 'dryness_barrier' && a.oil === 'shiny_all' },
  { penalty: 5, applies: (a) => a.oil === 'shiny_all' && a.hydration === 'tight_fast' },
];

/**
 * Consistency score of the answers (not a medical or statistical measure): 95 minus a penalty per
 * contradiction and 3 per routine step that matched neither skin type nor a concern, kept in 40..95.
 */
export function confidenceFor(answers: QuizAnswers, unexplainedSteps = 0): number {
  const penalty = CONTRADICTIONS.reduce((total, rule) => (rule.applies(answers) ? total + rule.penalty : total), 0);
  const raw = MAX_CONFIDENCE - penalty - PENALTY_PER_UNEXPLAINED_STEP * unexplainedSteps;
  return Math.round(Math.min(MAX_CONFIDENCE, Math.max(MIN_CONFIDENCE, raw)));
}
