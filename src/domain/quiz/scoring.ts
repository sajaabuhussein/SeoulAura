import type { SkinType } from '../catalog/types.ts';
import type { AnnotatedProduct, ProductTag, QuizProduct } from './annotate.ts';
import { impliedConcerns, type SkinProfile, type SkinTypeLabel, type SunExposure } from './profile.ts';
import type { GoalId } from './questions.ts';
import type { Slot } from './rules.ts';

/** One reason shown next to a recommended product (at most two per product). */
export type MatchReason =
  | { readonly code: 'pregnancySafeChoice' }
  | { readonly code: 'targetsConcern'; readonly concern: GoalId; readonly active: ProductTag }
  | { readonly code: 'dailySpf'; readonly sun: SunExposure }
  | { readonly code: 'doubleCleanse' }
  | { readonly code: 'skinTypeFit'; readonly skinType: SkinTypeLabel; readonly exact: boolean }
  | { readonly code: 'gentleForSensitive' }
  | { readonly code: 'slotRole'; readonly slot: Slot };

/** An ingredient family that helps a concern, optionally only in some part of the routine. */
interface ConcernActive {
  readonly tag: ProductTag;
  /** Counts only in this part of the routine (morning, evening or weekly). */
  readonly only?: 'AM' | 'PM' | 'weekly';
  /** A weak match counts for 30% and only when no strong active matches. */
  readonly weak?: boolean;
}

const ACTIVES_BY_CONCERN: Readonly<Record<GoalId, readonly ConcernActive[]>> = {
  breakouts: [
    { tag: 'bha' },
    { tag: 'azelaic' },
    { tag: 'niacinamide' },
    { tag: 'antiAcne' },
    { tag: 'soothing' },
    { tag: 'retinoid', only: 'PM' },
  ],
  pores_texture: [
    { tag: 'bha' },
    { tag: 'aha' },
    { tag: 'pha' },
    { tag: 'niacinamide' },
    { tag: 'retinoid' },
    { tag: 'clay', only: 'weekly' },
  ],
  dark_spots: [
    { tag: 'vitaminC', only: 'AM' },
    { tag: 'txa' },
    { tag: 'niacinamide' },
    { tag: 'kojic' },
    { tag: 'azelaic' },
    { tag: 'glutathione' },
    { tag: 'aha', only: 'PM' },
    { tag: 'retinoid' },
  ],
  dullness: [
    { tag: 'vitaminC' },
    { tag: 'aha' },
    { tag: 'pha' },
    { tag: 'niacinamide' },
    { tag: 'rice' },
    { tag: 'glutathione' },
  ],
  fine_lines: [
    { tag: 'retinoid' },
    { tag: 'bakuchiol' },
    { tag: 'peptide' },
    { tag: 'pdrn' },
    { tag: 'vitaminC', only: 'AM' },
    { tag: 'collagen', weak: true },
  ],
  dryness_barrier: [{ tag: 'barrier' }, { tag: 'humectant' }, { tag: 'pdrn' }],
  redness: [{ tag: 'soothing' }, { tag: 'azelaic' }, { tag: 'barrier' }],
};

const PRIMARY_WEIGHT = 15;
const SECONDARY_WEIGHT = 8;
const IMPLIED_WEIGHT = 4;
const WEAK_ACTIVE_FACTOR = 0.3;
const EXACT_SKIN_TYPE_POINTS = 10;
const ALL_SKIN_TYPES_POINTS = 4;
const OPPOSITE_SKIN_TYPE_POINTS = -6;
const PROFILE_SKIN_TAG_POINTS = 8;
const SERUM_BONUS = 6;
const NIGHT_TREATMENT_BONUS = 6;
const MIST_TONER_PENALTY = 10;
const SUN_STICK_PENALTY = 8;
const IRRITANT_PENALTY_HIGH_SENSITIVITY = 5;
const STRENGTH_AT_CEILING_PENALTY = 4;
const SERUM_KEY_ACTIVES: readonly ProductTag[] = ['vitaminC', 'niacinamide', 'txa', 'soothing', 'humectant'];
const OPPOSITE_SKIN_TYPE: Partial<Record<SkinTypeLabel, SkinTypeLabel>> = { Oily: 'Dry', Dry: 'Oily' };

/** Which part of the routine a slot belongs to, for the `only` restriction of an active. */
function routinePart(slot: Slot): 'AM' | 'PM' | 'weekly' | null {
  switch (slot) {
    case 'amSerum':
    case 'sunscreen':
      return 'AM';
    case 'pmTreatment':
      return 'PM';
    case 'weekly':
      return 'weekly';
    default:
      return null;
  }
}

const isTreatmentSlot = (slot: Slot): boolean =>
  slot === 'amSerum' || slot === 'pmTreatment' || slot === 'weekly';

/** First strong active of the concern that the product has (or else the first weak one). */
function matchingActive(item: AnnotatedProduct, concern: GoalId, slot: Slot): ConcernActive | null {
  const part = routinePart(slot);
  let weakMatch: ConcernActive | null = null;
  for (const active of ACTIVES_BY_CONCERN[concern]) {
    if (item.tags.has(active.tag) && !(active.only !== undefined && active.only !== part)) {
      if (active.weak !== true) {
        return active;
      }
      weakMatch ??= active;
    }
  }
  return weakMatch;
}

/** Concerns to score, each with its weight: primary goal, second goal, then implied concerns. */
function weightedConcerns(profile: SkinProfile): { concern: GoalId; weight: number }[] {
  const concerns = [{ concern: profile.primary, weight: PRIMARY_WEIGHT }];
  if (profile.secondary) {
    concerns.push({ concern: profile.secondary, weight: SECONDARY_WEIGHT });
  }
  for (const concern of impliedConcerns(profile)) {
    if (!concerns.some((entry) => entry.concern === concern)) {
      concerns.push({ concern, weight: IMPLIED_WEIGHT });
    }
  }
  return concerns;
}

/** Catalog skin-type tags that match this profile beyond the basic skin type. */
function profileSkinTags(profile: SkinProfile): SkinType[] {
  const goals = [profile.primary, profile.secondary];
  const has = (goal: GoalId): boolean => goals.includes(goal);
  const tags: SkinType[] = [];
  if (profile.sensitivity !== 'Low') tags.push('Sensitive');
  if (profile.acne !== 'None' || has('breakouts')) tags.push('Acne-Prone');
  if (has('fine_lines')) tags.push('Mature');
  if (has('dullness') || has('dark_spots')) tags.push('Dull');
  if (has('pores_texture')) tags.push('Large Pores');
  if (profile.dehydrated || has('dryness_barrier')) tags.push('Dehydrated');
  if (has('redness') || profile.sensitivity === 'High') tags.push('Redness');
  return tags;
}

function skinTypeFit(
  item: AnnotatedProduct,
  profile: SkinProfile,
  extraTags: readonly SkinType[],
): { points: number; reason: MatchReason | null } {
  const listed = item.product.skinType;
  const exact = listed.includes(profile.skinType);
  const forAll = listed.includes('All');
  let points = 0;
  let reason: MatchReason | null = null;
  if (exact) {
    points += EXACT_SKIN_TYPE_POINTS;
    reason = { code: 'skinTypeFit', skinType: profile.skinType, exact: true };
  } else if (forAll) {
    points += ALL_SKIN_TYPES_POINTS;
    reason = { code: 'skinTypeFit', skinType: profile.skinType, exact: false };
  } else {
    const opposite = OPPOSITE_SKIN_TYPE[profile.skinType];
    if (opposite && listed.includes(opposite)) {
      points += OPPOSITE_SKIN_TYPE_POINTS;
    }
  }
  points += PROFILE_SKIN_TAG_POINTS * extraTags.filter((tag) => listed.includes(tag)).length;
  return { points, reason };
}

/** Night treatment gets a bonus for anti-ageing (retinoid) or breakout (azelaic, leave-on BHA) goals. */
const nightRetinoidFocus = (profile: SkinProfile, slot: Slot): boolean =>
  slot === 'pmTreatment' && profile.primary === 'fine_lines' && profile.retinoidSafe && profile.sensitivity !== 'High';

const nightBreakoutFocus = (profile: SkinProfile, slot: Slot): boolean =>
  slot === 'pmTreatment' &&
  profile.sensitivity !== 'High' &&
  (profile.acne === 'Active' || profile.primary === 'breakouts');

const nightFocusBonus = (item: AnnotatedProduct, profile: SkinProfile, slot: Slot): number =>
  (nightRetinoidFocus(profile, slot) && item.tags.has('retinoid')) ||
  (nightBreakoutFocus(profile, slot) &&
    (item.tags.has('azelaic') || (item.tags.has('bha') && item.leaveOnExfoliant)))
    ? NIGHT_TREATMENT_BONUS
    : 0;

function reasonsFor(
  item: AnnotatedProduct,
  profile: SkinProfile,
  slot: Slot,
  concernReason: MatchReason | null,
  skinReason: MatchReason | null,
): MatchReason[] {
  const candidates: (MatchReason | null)[] = [
    !profile.retinoidSafe && slot === 'pmTreatment' ? { code: 'pregnancySafeChoice' } : null,
    concernReason,
    slot === 'sunscreen' ? { code: 'dailySpf', sun: profile.sunExposure } : null,
    slot === 'firstCleanse' ? { code: 'doubleCleanse' } : null,
    skinReason,
    profile.sensitivity !== 'Low' && (item.tags.has('soothing') || item.tags.has('barrier'))
      ? { code: 'gentleForSensitive' }
      : null,
    { code: 'slotRole', slot },
  ];
  return candidates.filter((reason): reason is MatchReason => reason !== null).slice(0, 2);
}

/** Score of one product for one step. `max` is the best score any product could reach there. */
export interface SlotScore {
  readonly score: number;
  readonly max: number;
  readonly reasons: readonly MatchReason[];
}

/** Scores how well a product fits the profile in a step (higher is better). */
export function scoreForSlot<P extends QuizProduct>(
  item: AnnotatedProduct<P>,
  profile: SkinProfile,
  slot: Slot,
): SlotScore {
  const extraTags = profileSkinTags(profile);
  const fit = skinTypeFit(item, profile, extraTags);
  let score = fit.points;
  let max = EXACT_SKIN_TYPE_POINTS + PROFILE_SKIN_TAG_POINTS * extraTags.length;
  let concernReason: MatchReason | null = null;
  let hitsPrimary = false;
  let hitsSecondary = false;
  for (const { concern, weight } of weightedConcerns(profile)) {
    max += weight;
    const active = matchingActive(item, concern, slot);
    if (active) {
      score += active.weak === true ? weight * WEAK_ACTIVE_FACTOR : weight;
      concernReason ??= { code: 'targetsConcern', concern, active: active.tag };
      if (concern === profile.primary) hitsPrimary = true;
      if (concern === profile.secondary) hitsSecondary = true;
    }
  }
  if (isTreatmentSlot(slot)) {
    max += SERUM_BONUS;
    const earnsBonus =
      slot === 'amSerum'
        ? SERUM_KEY_ACTIVES.some((tag) => item.tags.has(tag))
        : slot === 'pmTreatment'
          ? hitsPrimary
          : hitsPrimary || hitsSecondary;
    if (earnsBonus) score += SERUM_BONUS;
  }
  if (nightRetinoidFocus(profile, slot) || nightBreakoutFocus(profile, slot)) {
    max += NIGHT_TREATMENT_BONUS;
  }
  score += nightFocusBonus(item, profile, slot);
  if (item.tags.has('irritantSoft') && profile.sensitivity === 'High') score -= IRRITANT_PENALTY_HIGH_SENSITIVITY;
  if (
    profile.sensitivity === 'Medium' &&
    item.retinoidStrength !== null &&
    item.retinoidStrength === profile.strengthCeiling
  ) {
    score -= STRENGTH_AT_CEILING_PENALTY;
  }
  if (slot === 'toner' && item.format === 'mist') score -= MIST_TONER_PENALTY;
  if (item.format === 'sunStick') score -= SUN_STICK_PENALTY;
  return { score, max, reasons: reasonsFor(item, profile, slot, concernReason, fit.reason) };
}

/** Display match percentage: the score as a share of the best possible score, clamped to 0..100. */
export function matchPercentage(score: SlotScore): number {
  return Math.round((100 * Math.min(Math.max(score.score, 0), score.max)) / score.max);
}
