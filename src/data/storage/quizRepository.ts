import type { QuizContent, SavedQuiz } from '../../domain/quiz/content.ts';
import { PRIVATE_QUESTION_ID, withoutPrivateAnswer } from '../../domain/quiz/questions.ts';
import type { QuizRepository } from '../../domain/repositories.ts';
import type { SafeStorage } from './safeStorage.ts';
import { createStoredRepository, type Codec } from './storedRepository.ts';
import { isRecord } from './validate.ts';
import { ok } from '../../domain/result.ts';

/** Same key as the live site. */
export const QUIZ_KEY = 'seoul_aura_skin_quiz';
/** Result key of an even older quiz. The live site deleted it unread on every load; so do we. */
const OBSOLETE_KEY = 'skin_quiz_result';
/** v2 (live site) held all nine answers, pregnancy included; v3 holds the other eight only. */
const LEGACY_VERSION = 2;
const STORAGE_VERSION = 3;
const MAX_TIMESTAMP_LENGTH = 64;

/**
 * Quiz storage `{v:3, answers, completedAt}`. The pregnancy answer is never written: v2 data from
 * the live site is read, stripped of it and rewritten as v3 (the old site discards a v3 value as
 * an unknown version, so a rollback loses the saved result but cannot misread it). Every other
 * question must be answered with one of its own options and the secondary goal must differ from
 * the primary.
 */
export function createQuizRepository(
  storage: SafeStorage,
  questions: QuizContent['questions'],
): QuizRepository {
  const optionsByQuestion = new Map(
    questions.map((question) => [question.id, new Set(question.options.map((option) => option.id))]),
  );

  const validAnswers = (answers: unknown, expected: readonly string[]): answers is Record<string, string> =>
    isRecord(answers) &&
    Object.keys(answers).length === expected.length &&
    expected.every((questionId) => {
      const answer = answers[questionId];
      return typeof answer === 'string' && optionsByQuestion.get(questionId)?.has(answer) === true;
    }) &&
    answers.secondary !== answers.primary;

  const storedQuestions = [...optionsByQuestion.keys()].filter((id) => id !== PRIVATE_QUESTION_ID);

  const codec: Codec<SavedQuiz | null, SavedQuiz> = {
    key: QUIZ_KEY,
    empty: null,
    decode: (data) => {
      if (!isRecord(data)) {
        return undefined;
      }
      const legacy = data.v === LEGACY_VERSION;
      if (!legacy && data.v !== STORAGE_VERSION) {
        return undefined;
      }
      if (!validAnswers(data.answers, legacy ? [...optionsByQuestion.keys()] : storedQuestions)) {
        return undefined;
      }
      const completedAt = data.completedAt;
      const validStamp =
        (typeof completedAt === 'number' && Number.isFinite(completedAt)) ||
        (typeof completedAt === 'string' && completedAt.length <= MAX_TIMESTAMP_LENGTH);
      return validStamp
        ? { value: { answers: withoutPrivateAnswer(data.answers), completedAt }, changed: legacy }
        : undefined;
    },
    encode: (quiz) => ({ v: STORAGE_VERSION, answers: withoutPrivateAnswer(quiz.answers), completedAt: quiz.completedAt }),
  };
  const base = createStoredRepository(storage, codec);
  return {
    ...base,
    load() {
      storage.remove(OBSOLETE_KEY);
      const loaded = base.load();
      // Rewrite v2 data right away so the pregnancy answer does not stay on the device.
      if (loaded.migrated && loaded.value !== null && !base.save(loaded.value).ok) {
        storage.remove(QUIZ_KEY);
      }
      return loaded;
    },
    clear() {
      storage.remove(QUIZ_KEY);
      return ok(undefined);
    },
  };
}
