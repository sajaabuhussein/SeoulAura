import type { Ref } from 'react';

import type { QuizLanguage, QuizQuestion } from '../../../domain/quiz/content.ts';
import { optionIdsFor } from '../../../domain/quiz/questions.ts';
import { cx } from '../../cx.ts';
import { PillButton } from '../../components/Pill.tsx';
import { fill } from './quizText.ts';

interface QuestionStepProps {
  readonly question: QuizQuestion;
  readonly index: number;
  readonly total: number;
  readonly lang: QuizLanguage;
  readonly strings: Readonly<Record<string, string>>;
  readonly answers: Readonly<Record<string, string>>;
  readonly headingRef: Ref<HTMLHeadingElement>;
  readonly onAnswer: (optionId: string) => void;
  readonly onBack: () => void;
  readonly onNext: () => void;
  /** Shown when a valid earlier result is stored. */
  readonly onViewPrevious: (() => void) | null;
}

/** One question: progress, the options as radio pills, and Back / Next. */
export function QuestionStep({ question, index, total, lang, strings, answers, headingRef, onAnswer, onBack, onNext, onViewPrevious }: QuestionStepProps) {
  const text = (key: string): string => strings[key] ?? '';
  const allowed = new Set(optionIdsFor(question.id, answers));
  const options = question.options.filter((option) => allowed.has(option.id));
  const selected = answers[question.id];
  const headingClass = lang === 'ar' ? 'font-sans font-bold' : 'font-display font-normal';
  const questionHeadingId = `quiz-question-${question.id}`;

  return (
    <section aria-labelledby={questionHeadingId}>
      <div
        role="progressbar"
        aria-label={text('questionProgress')}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        className="mx-auto h-[6px] w-[200px] overflow-hidden rounded-full bg-petal"
      >
        <div className="h-full rounded-full bg-wine" style={{ width: `${String(((index + 1) / total) * 100)}%` }} />
      </div>
      <p className="m-0 mt-[14px] text-center text-[13px] font-semibold tracking-[1px]">
        {fill(text('questionOf'), { current: index + 1, total })}
      </p>
      <h2
        id={questionHeadingId}
        ref={headingRef}
        tabIndex={-1}
        className={cx('m-0 mt-[18px] text-center text-[34px] leading-[1.15] outline-none', headingClass)}
      >
        {question.text[lang]}
      </h2>
      <fieldset className="m-0 mt-[32px] grid min-w-0 gap-[12px] border-0 p-0">
        <legend className="sr-only">{question.text[lang]}</legend>
        {options.map((option) => (
          <label key={option.id} className="block cursor-pointer">
            <input
              type="radio"
              name={question.id}
              value={option.id}
              checked={selected === option.id}
              onChange={() => {
                onAnswer(option.id);
              }}
              className="peer sr-only"
            />
            <span className="box-border block rounded-full border-[1.5px] border-solid border-wine bg-transparent px-[28px] py-[16px] text-[15px] font-semibold text-wine peer-checked:bg-wine peer-checked:text-cream peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-wine">
              {option.text[lang]}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="mt-[32px] flex flex-wrap items-center justify-between gap-[12px]">
        {index > 0 ? (
          <PillButton variant="outline" onClick={onBack} className="bg-transparent min-h-[52px] px-[30px] text-[13px] tracking-[1.5px]">
            {text('back')}
          </PillButton>
        ) : (
          <span />
        )}
        <PillButton variant="primary" disabled={selected === undefined} onClick={onNext} className="min-h-[52px] px-[34px] text-[13px] tracking-[1.5px] disabled:cursor-not-allowed disabled:opacity-40">
          {text('next')}
        </PillButton>
      </div>
      {onViewPrevious !== null && (
        <div className="mt-[20px] text-center">
          <button
            type="button"
            onClick={onViewPrevious}
            className="cursor-pointer border-0 bg-transparent p-0 font-body text-[13px] font-bold tracking-[1px] text-wine underline"
          >
            {text('viewPrevious')}
          </button>
        </div>
      )}
    </section>
  );
}
