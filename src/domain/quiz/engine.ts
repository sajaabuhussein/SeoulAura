import { err, ok, type Result } from '../result.ts';
import { annotateProduct, type AnnotatedProduct, type QuizProduct } from './annotate.ts';
import {
  buildProfile,
  confidenceFor,
  personaFor,
  type PersonaKey,
  type SkinProfile,
} from './profile.ts';
import { parseAnswers, type QuizAnswers, type QuizAnswersError } from './questions.ts';
import {
  AM_SLOTS,
  PM_SLOTS,
  findPlacementViolations,
  findRoutineViolations,
  isEligible,
  isExcluded,
  type Placement,
  type RuleViolation,
  type Slot,
} from './rules.ts';
import { matchPercentage, scoreForSlot, type MatchReason, type SlotScore } from './scoring.ts';

/** Steps are filled in this order: the ones that shape the safety rules last, so they can be checked against earlier picks. */
const FILL_ORDER: readonly Slot[] = [
  'sunscreen',
  'moisturizer',
  'toner',
  'cleanser',
  'firstCleanse',
  'pmTreatment',
  'amSerum',
  'weekly',
];

/** One recommended product in a routine step. */
export interface RoutineStep<P extends QuizProduct> {
  readonly slot: Slot;
  readonly product: P;
  /** 0..100 share of the best score this step could reach (display only). */
  readonly matchPercentage: number;
  /** At most two reasons. */
  readonly reasons: readonly MatchReason[];
}

export interface Routine<P extends QuizProduct> {
  /** Morning steps in order (cleanser, toner, serum, moisturizer, sunscreen); steps without a safe product are missing. */
  readonly AM: readonly RoutineStep<P>[];
  /** Evening steps in order (first cleanse, cleanser, toner, treatment, moisturizer). */
  readonly PM: readonly RoutineStep<P>[];
  readonly weekly: RoutineStep<P> | null;
  /** Steps for which the catalog has no safe product ("No safe match in our catalog for this step"). */
  readonly unfilled: readonly Slot[];
}

/** Note codes shown under the routine. */
export type QuizNote = 'pregnancyRetinoidFree' | 'patchTest' | 'introduceSlowly' | 'reapplySpf';

export interface QuizResult<P extends QuizProduct> {
  readonly answers: QuizAnswers;
  readonly profile: SkinProfile;
  /** 40..95, how consistent the answers are. */
  readonly confidence: number;
  readonly persona: PersonaKey;
  readonly routine: Routine<P>;
  readonly notes: readonly QuizNote[];
  /**
   * Safety-net findings: steps dropped after the routine was built because a rule failed.
   * Expected to be empty; a caller should log any entry (rule and slot only).
   */
  readonly violations: readonly RuleViolation[];
}

/** Recommends a routine for a set of answers. */
export interface QuizEngine<P extends QuizProduct> {
  /** Validates the answers, then builds the profile, routine, confidence, persona and notes. */
  run(rawAnswers: object): Result<QuizResult<P>, QuizAnswersError>;
}

interface Candidate<P extends QuizProduct> extends SlotScore {
  readonly item: AnnotatedProduct<P>;
}

/** Leave-on or strong products that irritate more than a plain one; they lose ties. */
function harshness<P extends QuizProduct>(item: AnnotatedProduct<P>): number {
  const strong =
    item.leaveOnExfoliant ||
    item.tags.has('retinoid') ||
    item.vitaminCStrength === 'strong' ||
    item.tags.has('spicule') ||
    item.format === 'peelShot';
  return (strong ? 1 : 0) + (item.tags.has('irritantSoft') ? 1 : 0);
}

/**
 * Best score first. Equal scores go to the gentler product, then the product id, so the result is
 * deterministic. Catalog ratings are hidden and unverified, so they never decide a pick.
 */
function compareCandidates<P extends QuizProduct>(a: Candidate<P>, b: Candidate<P>): number {
  if (a.score !== b.score) return b.score - a.score;
  const gentler = harshness(a.item) - harshness(b.item);
  if (gentler !== 0) return gentler;
  const idA = a.item.product.id;
  const idB = b.item.product.id;
  return idA < idB ? -1 : idA > idB ? 1 : 0;
}

function toStep<P extends QuizProduct>(candidate: Candidate<P>, slot: Slot): RoutineStep<P> {
  return {
    slot,
    product: candidate.item.product,
    matchPercentage: matchPercentage(candidate),
    reasons: candidate.reasons,
  };
}

const stepsOf = <P extends QuizProduct>(routine: Routine<P>): RoutineStep<P>[] => [
  ...routine.AM,
  ...routine.PM,
  ...(routine.weekly ? [routine.weekly] : []),
];

/** Steps whose product matched neither the skin type nor a concern; each lowers the confidence. */
function countUnexplainedSteps<P extends QuizProduct>(routine: Routine<P>): number {
  // A product shared by the morning and evening cleanser/toner steps counts once per step.
  const bySlot = new Map<Slot, RoutineStep<P>>();
  for (const step of stepsOf(routine)) {
    bySlot.set(step.slot, step);
  }
  let unexplained = 0;
  for (const step of bySlot.values()) {
    const explained = step.reasons.some((reason) => reason.code === 'skinTypeFit' || reason.code === 'targetsConcern');
    if (!explained) unexplained += 1;
  }
  return unexplained;
}

function listNotes<P extends QuizProduct>(
  profile: SkinProfile,
  routine: Routine<P>,
  catalog: ReadonlyMap<string, AnnotatedProduct<P>>,
): QuizNote[] {
  const notes: QuizNote[] = [];
  if (!profile.retinoidSafe) notes.push('pregnancyRetinoidFree');
  if (profile.sensitivity !== 'Low') notes.push('patchTest');
  const needsSlowIntroduction = stepsOf(routine).some((step) => {
    const item = catalog.get(step.product.id);
    return (
      item !== undefined &&
      (item.tags.has('retinoid') || item.leaveOnExfoliant || item.format === 'peelShot' || item.tags.has('spicule'))
    );
  });
  if (needsSlowIntroduction) notes.push('introduceSlowly');
  if (profile.sunExposure === 'high') notes.push('reapplySpf');
  return notes;
}

/**
 * Builds the quiz engine for a product list. Annotating the products and grouping them by step
 * happens once here; `run` is then cheap enough to call on every answer change.
 */
export function createQuizEngine<P extends QuizProduct>(products: readonly P[]): QuizEngine<P> {
  const annotated = products.map((product) => annotateProduct(product));
  const byId = new Map(annotated.map((item) => [item.product.id, item] as const));
  const eligibleBySlot = new Map<Slot, AnnotatedProduct<P>[]>(
    FILL_ORDER.map((slot) => [slot, annotated.filter((item) => isEligible(item, slot))] as const),
  );

  function buildRoutine(profile: SkinProfile): Routine<P> {
    const chosen: Placement<P>[] = [];
    const stepBySlot = new Map<Slot, RoutineStep<P>>();
    for (const slot of FILL_ORDER) {
      const best = (eligibleBySlot.get(slot) ?? [])
        .filter((item) => !isExcluded(item, profile))
        .map((item): Candidate<P> => ({ item, ...scoreForSlot(item, profile, slot) }))
        .sort(compareCandidates)
        .find((candidate) => findPlacementViolations([...chosen, { slot, item: candidate.item }], profile).length === 0);
      if (best) {
        chosen.push({ slot, item: best.item });
        stepBySlot.set(slot, toStep(best, slot));
      }
    }
    return assemble(stepBySlot);
  }

  function assemble(stepBySlot: ReadonlyMap<Slot, RoutineStep<P>>): Routine<P> {
    const stepsFor = (slots: readonly Slot[]): RoutineStep<P>[] =>
      slots.flatMap((slot) => stepBySlot.get(slot) ?? []);
    return {
      AM: stepsFor(AM_SLOTS),
      PM: stepsFor(PM_SLOTS),
      weekly: stepBySlot.get('weekly') ?? null,
      unfilled: FILL_ORDER.filter((slot) => !stepBySlot.has(slot)),
    };
  }

  return {
    run(rawAnswers) {
      const parsed = parseAnswers(rawAnswers);
      if (!parsed.ok) {
        return err(parsed.error);
      }
      const answers = parsed.value;
      const profile = buildProfile(answers);
      let routine = buildRoutine(profile);
      const violations = findRoutineViolations(routine, profile, byId);
      if (violations.length > 0) {
        const kept = new Map<Slot, RoutineStep<P>>(stepsOf(routine).map((step) => [step.slot, step]));
        for (const violation of violations) {
          kept.delete(violation.slot);
        }
        routine = assemble(kept);
      }
      return ok({
        answers,
        profile,
        confidence: confidenceFor(answers, countUnexplainedSteps(routine)),
        persona: personaFor(profile),
        routine,
        notes: listNotes(profile, routine, byId),
        violations,
      });
    },
  };
}
