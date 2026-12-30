import { useCallback, useEffect, useState } from 'react';

import { PillButton } from '../components/Pill.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { type QuizRuntime, useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { QuizFlow } from './quiz/QuizFlow.tsx';
import { QUIZ_UNAVAILABLE } from './quiz/quizText.ts';

type Loaded = { readonly status: 'loading' } | { readonly status: 'failed' } | { readonly status: 'ready'; readonly runtime: QuizRuntime };

/** `/quiz`: loads the quiz engine on demand (loading and error states), then runs the quiz. */
export function QuizPage() {
  const { quiz } = useServices();
  const [state, setState] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  usePageTitle('Skin quiz');

  useEffect(() => {
    let cancelled = false;
    void quiz.loadRuntime().then((outcome) => {
      if (!cancelled) {
        setState(outcome.ok ? { status: 'ready', runtime: outcome.value } : { status: 'failed' });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [quiz, attempt]);

  const retry = useCallback((): void => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return (
    <PageShell footer="full">
      {state.status === 'ready' ? (
        <QuizFlow runtime={state.runtime} repository={quiz.repository} />
      ) : (
        <section className="mx-auto box-border flex min-h-[80vh] max-w-[760px] flex-col items-center justify-center gap-[16px] px-[32px] py-[96px] text-center">
          {state.status === 'loading' ? (
            <p role="status" className="m-0 font-script text-[32px]">loading…</p>
          ) : (
            <div role="alert" className="flex flex-col items-center gap-[16px]">
              <p className="m-0 text-[15px]">{QUIZ_UNAVAILABLE.message}</p>
              <PillButton variant="primary" onClick={retry} className="min-h-[52px] px-[34px] text-[13px] tracking-[1.5px]">
                {QUIZ_UNAVAILABLE.retry}
              </PillButton>
            </div>
          )}
        </section>
      )}
    </PageShell>
  );
}
