import type { Category } from '../catalog/types.ts';
import type { AnnotatedProduct, ProductFormat, QuizProduct } from './annotate.ts';
import type { SkinProfile } from './profile.ts';

/** Routine steps. Morning and evening lists are built from these. */
export type Slot =
  | 'firstCleanse'
  | 'cleanser'
  | 'toner'
  | 'amSerum'
  | 'pmTreatment'
  | 'moisturizer'
  | 'sunscreen'
  | 'weekly';

export const AM_SLOTS: readonly Slot[] = ['cleanser', 'toner', 'amSerum', 'moisturizer', 'sunscreen'];
export const PM_SLOTS: readonly Slot[] = ['firstCleanse', 'cleanser', 'toner', 'pmTreatment', 'moisturizer'];

const SLOT_CATEGORY: Readonly<Record<Slot, Category>> = {
  firstCleanse: 'Cleansers',
  cleanser: 'Cleansers',
  toner: 'Toners & Essences',
  amSerum: 'Serums & Ampoules',
  pmTreatment: 'Serums & Ampoules',
  moisturizer: 'Moisturizers',
  sunscreen: 'Sun Care',
  weekly: 'Masks & Treatments',
};

/** Formats that never belong in a routine step (they target one area or are bundles). */
const EXCLUDED_FORMATS: ReadonlySet<ProductFormat> = new Set(['eye', 'lip', 'spotPatch', 'trialKit', 'balmStick']);

/** A product chosen for a step. */
export interface Placement<P extends QuizProduct = QuizProduct> {
  readonly slot: Slot;
  readonly item: AnnotatedProduct<P>;
}

export type RuleName = 'eligibility' | 'exclusion' | 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6';

/** A routine rule that a chosen product breaks. */
export interface RuleViolation {
  readonly rule: RuleName;
  readonly slot: Slot;
  readonly productId: string;
}

/** No exfoliating acid, retinoid or vitamin C. */
const isPlain = (item: AnnotatedProduct): boolean =>
  !item.tags.has('aha') &&
  !item.tags.has('bha') &&
  !item.tags.has('pha') &&
  !item.tags.has('retinoid') &&
  !item.tags.has('vitaminC');

const isAcidExfoliant = (item: AnnotatedProduct): boolean =>
  item.tags.has('aha') || item.tags.has('bha') || item.tags.has('pha') || item.format === 'peelShot';

/** Leave-on AHA/BHA (the strong exfoliants that must not be stacked). */
const isStrongExfoliant = (item: AnnotatedProduct): boolean =>
  item.leaveOnExfoliant && (item.tags.has('aha') || item.tags.has('bha'));

/** True when the product may fill the step at all, regardless of the visitor's profile. */
export function isEligible(item: AnnotatedProduct, slot: Slot): boolean {
  if (EXCLUDED_FORMATS.has(item.format) || item.product.category !== SLOT_CATEGORY[slot]) {
    return false;
  }
  switch (slot) {
    case 'firstCleanse':
      return item.format === 'oilCleanser';
    case 'cleanser':
      return item.format !== 'oilCleanser' && !item.tags.has('vitaminC');
    case 'toner':
      return isPlain(item);
    case 'moisturizer':
      // Spicule creams are used morning and evening and stack with retinoids, so they never fill this step.
      return isPlain(item) && !item.tags.has('spicule');
    case 'amSerum':
      return (
        !item.tags.has('retinoid') &&
        !item.leaveOnExfoliant &&
        item.format !== 'peelShot' &&
        !item.tags.has('spicule')
      );
    case 'pmTreatment':
      return !item.tags.has('vitaminC');
    case 'sunscreen':
      return true;
    case 'weekly':
      return item.format === 'mask' || item.format === 'pad';
  }
}

/**
 * Safety exclusion for this visitor: too strong for high sensitivity, a retinoid/bakuchiol/leave-on
 * BHA/peel shot/kojic acid/tranexamic acid/spicule (any format) without an explicit "not pregnant"
 * (human pregnancy data for kojic acid and topical TXA is missing or conflicting, so they fail
 * closed), or stronger than the experience ceiling.
 */
export function isExcluded(item: AnnotatedProduct, profile: SkinProfile): boolean {
  const { tags } = item;
  const tooHarshForSensitiveSkin =
    profile.sensitivity === 'High' &&
    (tags.has('retinoid') ||
      isStrongExfoliant(item) ||
      item.format === 'peelShot' ||
      tags.has('spicule') ||
      item.vitaminCStrength === 'strong' ||
      (item.product.category === 'Cleansers' && tags.has('bha')) ||
      (item.format === 'pad' && (tags.has('aha') || tags.has('bha') || tags.has('pha'))));
  const unsafeWithoutPregnancyClearance =
    !profile.retinoidSafe &&
    (tags.has('retinoid') ||
      tags.has('bakuchiol') ||
      (item.leaveOnExfoliant && tags.has('bha')) ||
      item.format === 'peelShot' ||
      tags.has('kojic') ||
      tags.has('txa') ||
      // Micro-needle (spicule) products are kept out as a precaution: no pregnancy data was checked for them.
      tags.has('spicule'));
  const tooStrongForExperience =
    (profile.strengthCeiling === 'gentle' &&
      (item.retinoidStrength === 'moderate' ||
        item.retinoidStrength === 'strong' ||
        item.vitaminCStrength === 'strong' ||
        item.format === 'peelShot' ||
        tags.has('spicule'))) ||
    (profile.strengthCeiling === 'moderate' && item.retinoidStrength === 'strong');
  return tooHarshForSensitiveSkin || unsafeWithoutPregnancyClearance || tooStrongForExperience;
}

/**
 * Checks chosen products (in selection order) against eligibility, exclusion and the combination
 * rules: R1 no retinoid in the morning, R2 no vitamin C in the evening, R3 at most one leave-on
 * strong exfoliant, R4 no acid/retinoid night treatment together with an acid weekly treatment,
 * R6 one product per step and no product in two steps.
 */
export function findPlacementViolations(placements: readonly Placement[], profile: SkinProfile): RuleViolation[] {
  const violations: RuleViolation[] = [];
  const report = (rule: RuleName, placement: Placement): void => {
    violations.push({ rule, slot: placement.slot, productId: placement.item.product.id });
  };
  const slotById = new Map<string, Slot>();
  let strongExfoliants = 0;
  let nightTreatment: Placement | undefined;
  let weekly: Placement | undefined;
  for (const placement of placements) {
    const { slot, item } = placement;
    if (!isEligible(item, slot)) report('eligibility', placement);
    if (isExcluded(item, profile)) report('exclusion', placement);
    if (AM_SLOTS.includes(slot) && item.tags.has('retinoid')) report('R1', placement);
    if (PM_SLOTS.includes(slot) && item.tags.has('vitaminC')) report('R2', placement);
    if (slot !== 'weekly' && isStrongExfoliant(item)) {
      strongExfoliants += 1;
      if (strongExfoliants > 1) report('R3', placement);
    }
    if (slot === 'pmTreatment') nightTreatment = placement;
    if (slot === 'weekly') weekly = placement;
    const earlierSlot = slotById.get(item.product.id);
    if (earlierSlot !== undefined && earlierSlot !== slot) report('R6', placement);
    slotById.set(item.product.id, slot);
  }
  if (
    nightTreatment &&
    weekly &&
    (nightTreatment.item.tags.has('retinoid') || isAcidExfoliant(nightTreatment.item)) &&
    isAcidExfoliant(weekly.item)
  ) {
    report('R4', weekly);
  }
  return violations;
}

/** The shape of a built routine that {@link findRoutineViolations} re-checks. */
export interface RoutineStepRef {
  readonly slot: Slot;
  readonly product: { readonly id: string };
}

export interface RoutineRef {
  readonly AM: readonly RoutineStepRef[];
  readonly PM: readonly RoutineStepRef[];
  readonly weekly: RoutineStepRef | null;
}

/**
 * Final safety net over a finished routine: every product must still be in the catalog, no step
 * may hold two different products (R6), the morning sunscreen must be the last morning step (R5),
 * and the placement rules must hold.
 */
export function findRoutineViolations(
  routine: RoutineRef,
  profile: SkinProfile,
  catalog: ReadonlyMap<string, AnnotatedProduct>,
): RuleViolation[] {
  const violations: RuleViolation[] = [];
  const firstIdBySlot = new Map<Slot, string>();
  const placements: Placement[] = [];
  const steps = [...routine.AM, ...routine.PM, ...(routine.weekly ? [routine.weekly] : [])];
  for (const step of steps) {
    const { id } = step.product;
    const item = catalog.get(id);
    if (!item) {
      violations.push({ rule: 'eligibility', slot: step.slot, productId: id });
      continue;
    }
    const firstId = firstIdBySlot.get(step.slot);
    if (firstId === undefined) {
      firstIdBySlot.set(step.slot, id);
      placements.push({ slot: step.slot, item });
    } else if (firstId !== id) {
      violations.push({ rule: 'R6', slot: step.slot, productId: id });
    }
  }
  const lastMorningStep = routine.AM[routine.AM.length - 1];
  const sunscreen = routine.AM.find((step) => step.slot === 'sunscreen');
  if (sunscreen && lastMorningStep !== sunscreen) {
    violations.push({ rule: 'R5', slot: 'sunscreen', productId: sunscreen.product.id });
  }
  return [...violations, ...findPlacementViolations(placements, profile)];
}
