import { err, ok, type Result } from '../result.ts';

/** Goal ids offered by the `primary` and `secondary` questions, in display order. */
export const GOAL_IDS = [
  'breakouts',
  'dark_spots',
  'dullness',
  'fine_lines',
  'dryness_barrier',
  'redness',
  'pores_texture',
] as const;
export type GoalId = (typeof GOAL_IDS)[number];

/** Option of the `secondary` question that means "no second goal". */
export const NO_SECOND_GOAL = 'none';

/** The nine questions with their option ids, in quiz order (copy lives in `quiz-content.json`). */
export const QUESTIONS = [
  { id: 'oil', options: ['tight_flaky', 'comfortable', 'tzone', 'shiny_all'] },
  { id: 'hydration', options: ['tight_fast', 'slightly_tight', 'comfortable', 'never_tight'] },
  { id: 'reactivity', options: ['very_easily', 'new_products', 'rarely'] },
  { id: 'breakouts', options: ['constant', 'occasional', 'rarely'] },
  { id: 'primary', options: GOAL_IDS },
  { id: 'secondary', options: [...GOAL_IDS, NO_SECOND_GOAL] },
  { id: 'sun', options: ['high', 'moderate', 'low'] },
  { id: 'experience', options: ['never', 'occasionally', 'regularly'] },
  { id: 'pregnancy', options: ['yes', 'no', 'prefer_not'] },
] as const;

/**
 * The one question whose answer is never written to storage (health data). The quiz asks it again
 * every time results are shown.
 */
export const PRIVATE_QUESTION_ID = 'pregnancy' satisfies QuestionId;

/** Copy of `answers` without the private question, safe to persist. */
export function withoutPrivateAnswer(answers: object): Record<string, string> {
  return Object.fromEntries(Object.entries(answers).filter(([id]) => id !== PRIVATE_QUESTION_ID));
}

export type QuestionId = (typeof QUESTIONS)[number]['id'];

/** A complete, validated set of answers: one option id per question. */
export interface QuizAnswers {
  readonly oil: 'tight_flaky' | 'comfortable' | 'tzone' | 'shiny_all';
  readonly hydration: 'tight_fast' | 'slightly_tight' | 'comfortable' | 'never_tight';
  readonly reactivity: 'very_easily' | 'new_products' | 'rarely';
  readonly breakouts: 'constant' | 'occasional' | 'rarely';
  readonly primary: GoalId;
  readonly secondary: GoalId | typeof NO_SECOND_GOAL;
  readonly sun: 'high' | 'moderate' | 'low';
  readonly experience: 'never' | 'occasionally' | 'regularly';
  readonly pregnancy: 'yes' | 'no' | 'prefer_not';
}

/** Why a set of answers was rejected, and which question is at fault (the first one in quiz order). */
export interface QuizAnswersError {
  readonly code: 'incomplete' | 'invalid_answer';
  readonly questionId: QuestionId;
}

/** True when `optionId` is one of the options of `questionId`. */
export function isValidOption(questionId: QuestionId, optionId: unknown): boolean {
  const question = QUESTIONS.find((candidate) => candidate.id === questionId);
  return (
    typeof optionId === 'string' &&
    question !== undefined &&
    (question.options as readonly string[]).includes(optionId)
  );
}

/**
 * Option ids the UI may offer for a question. The `secondary` question hides the goal already
 * chosen as `primary`; an unknown question has no options.
 */
export function optionIdsFor(questionId: string, answers: Readonly<Record<string, unknown>>): readonly string[] {
  const question = QUESTIONS.find((candidate) => candidate.id === questionId);
  if (question === undefined) {
    return [];
  }
  return questionId === 'secondary'
    ? question.options.filter((optionId) => optionId !== answers.primary)
    : question.options;
}

/**
 * Checks untrusted answers (for example read from storage). Every question needs a valid option
 * and the second goal must differ from the first. Extra keys are ignored.
 */
export function parseAnswers(input: object): Result<QuizAnswers, QuizAnswersError> {
  const values = input as Readonly<Record<string, unknown>>;
  for (const { id } of QUESTIONS) {
    if (!Object.hasOwn(values, id) || values[id] === undefined) {
      return err({ code: 'incomplete', questionId: id });
    }
    if (!isValidOption(id, values[id])) {
      return err({ code: 'invalid_answer', questionId: id });
    }
  }
  // Every key was checked against its allow-list above.
  const answers = values as unknown as QuizAnswers;
  if (answers.secondary === answers.primary) {
    return err({ code: 'invalid_answer', questionId: 'secondary' });
  }
  return ok(Object.fromEntries(QUESTIONS.map(({ id }) => [id, answers[id]])) as unknown as QuizAnswers);
}
