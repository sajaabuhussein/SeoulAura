import { useEffect, useRef, useState } from 'react';

import { logWarn } from '../../../data/log.ts';
import type { Product } from '../../../domain/catalog/types.ts';
import type { QuizLanguage } from '../../../domain/quiz/content.ts';
import type { QuizResult } from '../../../domain/quiz/engine.ts';
import { PRIVATE_QUESTION_ID, withoutPrivateAnswer } from '../../../domain/quiz/questions.ts';
import type { QuizRepository } from '../../../domain/repositories.ts';
import { PillButton } from '../../components/Pill.tsx';
import { Sparkle } from '../../components/Sparkle.tsx';
import { cx } from '../../cx.ts';
import type { QuizRuntime } from '../../services.tsx';
import { QuestionStep } from './QuestionStep.tsx';
import { QuizResults } from './QuizResults.tsx';
import { SAVED_NOTE } from './savedNoteText.ts';

/** Pause shown on "Analyzing your skin profile..." before the result appears (kept from the live site). */
export const CALCULATING_MS = 1500;

type Phase = 'questions' | 'calculating' | 'results' | 'error';

interface QuizFlowProps {
  readonly runtime: QuizRuntime;
  readonly repository: QuizRepository;
  /** Length of the calculating pause; tests pass 0. */
  readonly calculatingMs?: number;
}

/**
 * The quiz: nine questions, a short calculating state, then the routine. English and Arabic are
 * switched in place; only this container flips to right-to-left. The engine runs once per
 * completion and its answers are saved so the result can be shown again on a later visit.
 */
export function QuizFlow({ runtime, repository, calculatingMs = CALCULATING_MS }: QuizFlowProps) {
  const { engine, content } = runtime;
  const [lang, setLang] = useState<QuizLanguage>('en');
  const [phase, setPhase] = useState<Phase>('questions');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Readonly<Record<string, string>>>({});
  const [result, setResult] = useState<QuizResult<Product> | null>(null);
  const [saved, setSaved] = useState(() => repository.load().value);
  const [savedDeleted, setSavedDeleted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const strings = content.strings[lang];
  const text = (key: string): string => strings[key] ?? '';
  const isArabic = lang === 'ar';
  const headingClass = isArabic ? 'font-sans font-bold' : 'font-display font-normal';
  const question = content.questions[step];

  // Move focus to the new heading when the step or screen changes (not on first load).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: false });
  }, [phase, step]);

  useEffect(() => {
    if (phase !== 'calculating') {
      return undefined;
    }
    const timer = setTimeout(() => {
      const outcome = engine.run(answers);
      if (!outcome.ok) {
        logWarn('quiz_evaluate_failed', { code: outcome.error.code, question: outcome.error.questionId });
        setPhase('error');
        return;
      }
      for (const violation of outcome.value.violations) {
        logWarn('quiz_rule_violation', { rule: violation.rule, slot: violation.slot });
      }
      // The pregnancy answer stays in memory only; the repository drops it before writing.
      const storable = withoutPrivateAnswer(outcome.value.answers);
      const completedAt = new Date().toISOString();
      if (repository.save({ answers: storable, completedAt }).ok) {
        setSaved({ answers: storable, completedAt });
      } else {
        logWarn('quiz_save_failed');
        setSaved(null);
      }
      setSavedDeleted(false);
      setResult(outcome.value);
      setPhase('results');
    }, calculatingMs);
    return () => {
      clearTimeout(timer);
    };
  }, [phase, answers, engine, repository, calculatingMs]);

  const answer = (optionId: string): void => {
    if (question === undefined) {
      return;
    }
    setAnswers((current) => {
      const next = { ...current, [question.id]: optionId };
      // The second goal must differ from the first: drop it when the first changes to match.
      if (question.id === 'primary' && next.secondary === optionId) {
        delete next.secondary;
      }
      return next;
    });
  };

  const next = (): void => {
    if (step + 1 < content.questions.length) {
      setStep(step + 1);
    } else {
      setPhase('calculating');
    }
  };

  const retake = (): void => {
    repository.clear();
    setSaved(null);
    setAnswers({});
    setResult(null);
    setStep(0);
    setPhase('questions');
  };

  /**
   * Re-opens a saved result. Saved answers never include pregnancy, so the quiz goes straight to
   * that last question; the result is only shown once it is answered again.
   */
  const viewPrevious = (): void => {
    const lastStep = content.questions.findIndex((candidate) => candidate.id === PRIVATE_QUESTION_ID);
    if (saved === null || lastStep < 0) {
      return;
    }
    setAnswers(saved.answers);
    setStep(lastStep);
  };

  const deleteSaved = (): void => {
    repository.clear();
    setSaved(null);
    setSavedDeleted(true);
  };

  return (
    <div dir={isArabic ? 'rtl' : 'ltr'} lang={lang} className={cx('mx-auto box-border max-w-[760px] px-[32px] pb-[96px] pt-[48px]', isArabic && 'font-sans')}>
      <div className="flex flex-wrap items-start justify-between gap-[16px]">
        <div>
          <h1 className={cx('m-0 text-[52px] leading-none tracking-[-1px]', headingClass)}>{text('quizTitle')}</h1>
          <p className="m-0 mt-[10px] text-[15px] leading-[1.6]">{text('quizSubtitle')}</p>
        </div>
        <button
          type="button"
          lang={isArabic ? 'en' : 'ar'}
          onClick={() => {
            setLang(isArabic ? 'en' : 'ar');
          }}
          className="cursor-pointer rounded-full border-[1.5px] border-solid border-wine bg-transparent px-[18px] py-[10px] font-body text-[14px] font-semibold text-wine"
        >
          {isArabic ? 'English' : 'العربية'}
        </button>
      </div>

      <div className="mt-[40px]">
        {phase === 'questions' && question !== undefined && (
          <QuestionStep
            question={question}
            index={step}
            total={content.questions.length}
            lang={lang}
            strings={strings}
            answers={answers}
            headingRef={heading}
            onAnswer={answer}
            onBack={() => {
              setStep(Math.max(0, step - 1));
            }}
            onNext={next}
            onViewPrevious={saved === null ? null : viewPrevious}
          />
        )}
        {phase === 'calculating' && (
          <div role="status" className="flex flex-col items-center gap-[14px] py-[72px] text-center">
            <span className="motion-safe:animate-spin"><Sparkle size={44} fill="#6E0F1C" /></span>
            <h2 ref={heading} tabIndex={-1} className={cx('m-0 text-[30px] outline-none', headingClass)}>{text('calculating')}</h2>
            <p className="m-0 text-[15px]">{text('calculatingSub')}</p>
          </div>
        )}
        {phase === 'error' && (
          <div role="alert" className="flex flex-col items-center gap-[14px] py-[72px] text-center">
            <h2 ref={heading} tabIndex={-1} className={cx('m-0 text-[30px] outline-none', headingClass)}>{text('errorTitle')}</h2>
            <p className="m-0 text-[15px]">{text('errorBody')}</p>
            <PillButton variant="primary" onClick={retake} className="mt-[8px] min-h-[52px] px-[34px] text-[13px] tracking-[1.5px]">
              {text('retry')}
            </PillButton>
          </div>
        )}
        {phase === 'results' && result !== null && (
          <>
            <QuizResults runtime={runtime} result={result} lang={lang} headingRef={heading} onRetake={retake} />
            {(saved !== null || savedDeleted) && (
              <div className="mt-[32px] text-center text-[13px] leading-[1.7]">
                <p role="status" className="m-0">{saved === null ? SAVED_NOTE[lang].deleted : SAVED_NOTE[lang].saved}</p>
                {saved !== null && (
                  <button
                    type="button"
                    onClick={deleteSaved}
                    className="mt-[8px] cursor-pointer border-0 bg-transparent p-0 font-body text-[13px] font-bold tracking-[1px] text-wine underline"
                  >
                    {SAVED_NOTE[lang].action}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {phase !== 'results' && (
        <p className="m-0 mt-[48px] text-center text-[12px] leading-[1.7] text-muted">{text('infoDisclaimer')}</p>
      )}
    </div>
  );
}
