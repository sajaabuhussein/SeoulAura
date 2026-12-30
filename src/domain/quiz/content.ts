/** English and Arabic text for one string. */
export interface LocalizedText {
  readonly en: string;
  readonly ar: string;
}

export interface QuizOption {
  readonly id: string;
  readonly text: LocalizedText;
}

export interface QuizQuestion {
  readonly id: string;
  readonly text: LocalizedText;
  readonly options: readonly QuizOption[];
}

export type QuizLanguage = 'en' | 'ar';

/** Static quiz copy extracted from the live site (questions, goals, UI strings in both languages). */
export interface QuizContent {
  /** Goal options keyed by goal id (used by the `primary` and `secondary` questions). */
  readonly goals: Readonly<Record<string, QuizOption>>;
  /** Goal ids in display order. */
  readonly goalOrder: readonly string[];
  /** The "Nothing else right now" option of the `secondary` question. */
  readonly noneOption: QuizOption;
  /** Nine questions, in order; `primary` and `secondary` already list their goal options. */
  readonly questions: readonly QuizQuestion[];
  /** UI strings per language; both languages define the same keys. */
  readonly strings: Readonly<Record<QuizLanguage, Readonly<Record<string, string>>>>;
}

/** Saved quiz answers (`seoul_aura_skin_quiz` v3). Results are recomputed from them, never stored. */
export interface SavedQuiz {
  /** Answer option id per question id, without the pregnancy answer, which is asked again on every view. */
  readonly answers: Readonly<Record<string, string>>;
  /** ISO timestamp or epoch milliseconds as stored by the live site. */
  readonly completedAt: number | string;
}
