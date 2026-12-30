import { err, ok, type Result } from '../../domain/result.ts';
import type { LocalizedText } from '../../domain/quiz/content.ts';
import {
  PREGNANCY_NOTE,
  PREGNANCY_SAFE_CHOICE_REASON,
} from '../../domain/quiz/notes.ts';
import { GOAL_IDS } from '../../domain/quiz/questions.ts';
import quizCopyJson from './quiz-copy.json' with { type: 'json' };
import { isRecord } from '../storage/validate.ts';

/** Persona keys the engine can return. */
export const PERSONA_KEYS = ['sensitiveSoul', 'glowSeeker', 'clearPath', 'youthGuardian', 'barrierBuilder'] as const;
export type PersonaId = (typeof PERSONA_KEYS)[number];

const SKIN_TYPES = ['Dry', 'Normal', 'Combination', 'Oily'] as const;
const SLOTS = ['firstCleanse', 'cleanser', 'toner', 'amSerum', 'pmTreatment', 'moisturizer', 'sunscreen', 'weekly'] as const;
const SUN_LEVELS = ['high', 'moderate', 'low'] as const;
const NOTE_CODES = ['pregnancyRetinoidFree', 'patchTest', 'introduceSlowly', 'reapplySpf'] as const;
const ACNE_LEVELS = ['None', 'Occasional', 'Active'] as const;
const REASON_KEYS = ['skinTypeExact', 'skinTypeAll', 'targetsConcern', 'gentleForSensitive', 'doubleCleanse'] as const;

/**
 * Result-screen text of the quiz in English and Arabic, extracted from the live site by
 * `tools/extract-legacy.py` (`quiz-copy.json`). Tables are keyed by the engine's own codes.
 * The pregnancy note and reason come from `domain/quiz/notes.ts`, which replaces the live
 * wording (QA2), so the UI never shows the superseded strings.
 */
export interface QuizCopy {
  readonly skinTypes: Readonly<Record<(typeof SKIN_TYPES)[number], LocalizedText>>;
  readonly concerns: Readonly<Record<(typeof GOAL_IDS)[number], LocalizedText>>;
  /** Ingredient family names, keyed by the engine's product tag. */
  readonly actives: Readonly<Record<string, LocalizedText>>;
  readonly slotLabels: Readonly<Record<(typeof SLOTS)[number], LocalizedText>>;
  readonly slotRoles: Readonly<Record<(typeof SLOTS)[number], LocalizedText>>;
  readonly dailySpf: Readonly<Record<(typeof SUN_LEVELS)[number], LocalizedText>>;
  readonly personas: Readonly<Record<PersonaId, { readonly name: LocalizedText; readonly description: LocalizedText }>>;
  readonly strategy: Readonly<Record<PersonaId, LocalizedText>>;
  readonly strategySensitive: LocalizedText;
  readonly whyItWorks: Readonly<Record<PersonaId, LocalizedText>>;
  readonly forecast: Readonly<Record<PersonaId, LocalizedText>>;
  readonly notes: Readonly<Record<(typeof NOTE_CODES)[number], LocalizedText>>;
  readonly acneLevels: Readonly<Record<(typeof ACNE_LEVELS)[number], LocalizedText>>;
  /** Sentence patterns with `{skin}`, `{concern}` and `{active}` placeholders. */
  readonly reasons: Readonly<Record<(typeof REASON_KEYS)[number] | 'pregnancySafeChoice', LocalizedText>>;
}

const isLocalized = (value: unknown): value is LocalizedText =>
  isRecord(value) && typeof value.en === 'string' && value.en !== '' && typeof value.ar === 'string' && value.ar !== '';

/** True when `table` has a localized entry for every key. */
function hasEntries(table: unknown, keys: readonly string[]): table is Record<string, LocalizedText> {
  return isRecord(table) && keys.every((key) => isLocalized(table[key]));
}

/** Checks the extracted JSON and applies the pregnancy wording; `invalid_data` names the bad table. */
export function parseQuizCopy(raw: unknown): Result<QuizCopy, string> {
  if (!isRecord(raw)) {
    return err('quiz copy is not an object');
  }
  const tables: readonly (readonly [string, readonly string[]])[] = [
    ['skinTypes', SKIN_TYPES],
    ['concerns', GOAL_IDS],
    ['slotLabels', SLOTS],
    ['slotRoles', SLOTS],
    ['dailySpf', SUN_LEVELS],
    ['strategy', PERSONA_KEYS],
    ['whyItWorks', PERSONA_KEYS],
    ['forecast', PERSONA_KEYS],
    ['notes', NOTE_CODES],
    ['acneLevels', ACNE_LEVELS],
    ['reasons', REASON_KEYS],
  ];
  for (const [name, keys] of tables) {
    if (!hasEntries(raw[name], keys)) {
      return err(`quiz copy table "${name}" is incomplete`);
    }
  }
  const personas = raw.personas;
  const personasValid =
    isRecord(personas) &&
    PERSONA_KEYS.every((key) => {
      const persona = personas[key];
      return isRecord(persona) && isLocalized(persona.name) && isLocalized(persona.description);
    });
  if (!personasValid) {
    return err('quiz copy table "personas" is incomplete');
  }
  if (!isRecord(raw.actives) || !Object.values(raw.actives).every(isLocalized)) {
    return err('quiz copy table "actives" is incomplete');
  }
  if (!isLocalized(raw.strategySensitive)) {
    return err('quiz copy "strategySensitive" is missing');
  }
  // Every table was checked above; the cast only attaches the precise key types.
  const copy = raw as unknown as QuizCopy;
  return ok({
    ...copy,
    notes: { ...copy.notes, pregnancyRetinoidFree: PREGNANCY_NOTE },
    reasons: { ...copy.reasons, pregnancySafeChoice: PREGNANCY_SAFE_CHOICE_REASON },
  });
}

/** The bundled quiz copy, validated. */
export function loadQuizCopy(): Result<QuizCopy, string> {
  return parseQuizCopy(quizCopyJson);
}
