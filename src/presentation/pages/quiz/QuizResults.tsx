import { useState, type Ref } from 'react';
import { Link } from 'react-router';

import type { Product } from '../../../domain/catalog/types.ts';
import { MAX_QTY } from '../../../domain/cart/cart.ts';
import { formatPrice } from '../../../domain/format.ts';
import type { QuizLanguage } from '../../../domain/quiz/content.ts';
import type { QuizResult, RoutineStep } from '../../../domain/quiz/engine.ts';
import type { SkinProfile } from '../../../domain/quiz/profile.ts';
import { AM_SLOTS, PM_SLOTS, type Slot } from '../../../domain/quiz/rules.ts';
import { ArchImage } from '../../components/ArchImage.tsx';
import { PillButton, PillLink } from '../../components/Pill.tsx';
import { VisuallyHidden } from '../../components/VisuallyHidden.tsx';
import { cx } from '../../cx.ts';
import type { QuizRuntime } from '../../services.tsx';
import { useCart } from '../../stores/useCart.ts';
import { useServices } from '../../services.tsx';
import {
  EXTRA_COPY,
  allSteps,
  fill,
  keyActives,
  mainFocus,
  profileRows,
  reasonText,
  strategyText,
  uniqueProducts,
  whyItWorksText,
} from './quizText.ts';

interface QuizResultsProps {
  readonly runtime: QuizRuntime;
  readonly result: QuizResult<Product>;
  readonly lang: QuizLanguage;
  readonly headingRef: Ref<HTMLHeadingElement>;
  readonly onRetake: () => void;
}

function StepCard({ step, lang, runtime, profile, notice, onAdd }: { readonly step: RoutineStep<Product>; readonly lang: QuizLanguage; readonly runtime: QuizRuntime; readonly profile: SkinProfile; readonly notice: string | null; readonly onAdd: (product: Product) => void }) {
  const cart = useCart();
  const strings = runtime.content.strings[lang];
  const { product } = step;
  const inCart = cart.lines.some((line) => line.productId === product.id);
  const reasons = step.reasons.flatMap((reason) => reasonText(reason, lang, runtime.copy, profile) ?? []);
  const href = `/product/${product.id}`;

  return (
    <div className="flex gap-[16px] rounded-[18px] border-[1.5px] border-solid border-petal bg-white p-[16px]">
      <Link to={href} aria-hidden="true" tabIndex={-1} className="flex-none">
        <ArchImage src={product.image} alt={`${product.brand} ${product.displayName}`} variant="thumb" fallbackLabel={product.brand} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold tracking-[2px] text-muted">{runtime.copy.slotLabels[step.slot][lang]}</div>
        <div className="mt-[4px] text-[11px] font-bold tracking-[2.5px]">{product.brand.toUpperCase()}</div>
        <Link to={href} className={cx('mt-[2px] block text-[18px] leading-[1.25] no-underline', lang === 'ar' ? 'font-sans font-bold' : 'font-display')}>
          {product.displayName}
        </Link>
        {reasons.length > 0 && (
          <ul className="m-0 mt-[8px] list-none p-0 text-[13px] leading-[1.6]">
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
        <div className="mt-[12px] flex flex-wrap items-center gap-[12px]">
          <bdi className="text-[16px] font-bold">{formatPrice(product.price)}</bdi>
          <button
            type="button"
            aria-label={fill(strings.addProductToCart ?? '', { name: product.displayName })}
            onClick={() => {
              onAdd(product);
            }}
            className="flex h-[40px] w-[40px] cursor-pointer items-center justify-center rounded-full border-0 bg-wine p-0 text-[18px] font-bold text-cream"
          >
            {inCart ? '✓' : '+'}
          </button>
        </div>
        {notice !== null && <p role="alert" className="m-0 mt-[8px] text-[13px] font-semibold">{notice}</p>}
      </div>
    </div>
  );
}

function EmptyStep({ slot, lang, runtime }: { readonly slot: Slot; readonly lang: QuizLanguage; readonly runtime: QuizRuntime }) {
  const strings = runtime.content.strings[lang];
  return (
    <div className="rounded-[18px] border-[1.5px] border-dashed border-wine p-[16px]">
      <div className="text-[11px] font-bold tracking-[2px] text-muted">{runtime.copy.slotLabels[slot][lang]}</div>
      <p className="m-0 mt-[6px] text-[14px]">{strings.noSafeMatch}</p>
      <Link to="/shop" className="mt-[8px] inline-block text-[13px] font-bold underline">
        {strings.shopForStep}
      </Link>
    </div>
  );
}

function RoutineList({ title, slots, steps, lang, runtime, profile, noticeFor, onAdd }: { readonly title: string; readonly slots: readonly Slot[]; readonly steps: readonly RoutineStep<Product>[]; readonly lang: QuizLanguage; readonly runtime: QuizRuntime; readonly profile: SkinProfile; readonly noticeFor: (product: Product) => string | null; readonly onAdd: (product: Product) => void }) {
  const headingClass = lang === 'ar' ? 'font-sans font-bold' : 'font-display font-normal';
  return (
    <section className="mt-[28px]">
      <h4 className={cx('m-0 text-[24px]', headingClass)}>{title}</h4>
      <ol className="m-0 mt-[14px] grid list-none gap-[14px] p-0">
        {slots.map((slot, index) => {
          const step = steps.find((candidate) => candidate.slot === slot);
          return (
            <li key={slot} className="flex gap-[14px]">
              <span aria-hidden="true" className="mt-[16px] flex h-[32px] w-[32px] flex-none items-center justify-center rounded-full bg-wine text-[14px] font-bold text-cream">
                {index + 1}
              </span>
              <span className="sr-only">{fill(runtime.content.strings[lang].stepNumber ?? '', { n: index + 1 })}</span>
              <div className="min-w-0 flex-1">
                {step === undefined ? <EmptyStep slot={slot} lang={lang} runtime={runtime} /> : <StepCard step={step} lang={lang} runtime={runtime} profile={profile} notice={noticeFor(step.product)} onAdd={onAdd} />}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Results: persona and profile, strategy, the routine step by step, notes, and add-to-cart actions. No scores. */
export function QuizResults({ runtime, result, lang, headingRef, onRetake }: QuizResultsProps) {
  const { copy } = runtime;
  const strings = runtime.content.strings[lang];
  const text = (key: string): string => strings[key] ?? '';
  const cart = useCart();
  const { claims } = useServices();
  // `productId` is the product whose "+" produced the message; null for the whole-routine button.
  const [status, setStatus] = useState<{ readonly kind: 'idle' | 'added' | 'full' | 'max'; readonly productId: string | null }>({ kind: 'idle', productId: null });
  const persona = copy.personas[result.persona];
  const products = uniqueProducts(result);
  const total = products.reduce((sum, product) => sum + Math.round(product.price * 100), 0) / 100;
  const actives = keyActives(result);
  const why = whyItWorksText(result, lang, copy);
  const pregnancyNote = result.notes.includes('pregnancyRetinoidFree');
  const otherNotes = result.notes.filter((note) => note !== 'pregnancyRetinoidFree');
  const headingClass = lang === 'ar' ? 'font-sans font-bold' : 'font-display font-normal';
  const hasSteps = allSteps(result).length > 0;

  const messageFor = (kind: 'full' | 'max'): string => (kind === 'full' ? EXTRA_COPY.cartFull[lang] : EXTRA_COPY.maxQty[lang]);
  const noticeFor = (product: Product): string | null =>
    status.productId === product.id && (status.kind === 'full' || status.kind === 'max') ? messageFor(status.kind) : null;

  const addOne = (product: Product): void => {
    const current = cart.lines.find((line) => line.productId === product.id)?.qty ?? 0;
    if (current >= MAX_QTY) {
      setStatus({ kind: 'max', productId: product.id });
      return;
    }
    setStatus({ kind: cart.add(product.id, 1).ok ? 'added' : 'full', productId: product.id });
  };

  const addFullRoutine = (): void => {
    const inCart = new Set(cart.lines.map((line) => line.productId));
    let full = false;
    for (const product of products) {
      if (!inCart.has(product.id) && !cart.add(product.id, 1).ok) {
        full = true;
      }
    }
    setStatus({ kind: full ? 'full' : 'added', productId: null });
  };

  return (
    <div className="grid gap-[36px]">
      <section aria-labelledby="quiz-persona" className="rounded-[24px] bg-blush p-[28px]">
        <p className="m-0 text-[12px] font-bold tracking-[2.5px]">{text('yourPersona')}</p>
        <h2 id="quiz-persona" ref={headingRef} tabIndex={-1} className={cx('m-0 mt-[8px] text-[42px] leading-[1.1] outline-none', headingClass)}>
          {persona.name[lang]}
        </h2>
        <p className="m-0 mt-[12px] text-[16px] leading-[1.7]">{persona.description[lang]}</p>
        <dl aria-label={text('yourSkinProfile')} className="m-0 mt-[22px] grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-[12px]">
          {profileRows(result.profile, lang, copy, strings).map((row) => (
            <div key={row.label} className="rounded-[12px] bg-cream px-[14px] py-[10px]">
              <dt className="text-[11px] font-bold tracking-[1.5px] text-muted">{row.label}</dt>
              <dd className="m-0 mt-[2px] text-[15px] font-semibold">{row.value}</dd>
            </div>
          ))}
          <div className="rounded-[12px] bg-cream px-[14px] py-[10px] [grid-column:1/-1]">
            <dt className="text-[11px] font-bold tracking-[1.5px] text-muted">{text('mainFocus')}</dt>
            <dd className="m-0 mt-[2px] text-[15px] font-semibold first-letter:uppercase">{mainFocus(result.profile, lang, copy)}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="quiz-strategy">
        <h3 id="quiz-strategy" className={cx('m-0 text-[28px]', headingClass)}>{text('yourStrategy')}</h3>
        <p className="m-0 mt-[10px] text-[15px] leading-[1.75]">{strategyText(result, lang, copy)}</p>
        {why !== null && <p className="m-0 mt-[10px] text-[15px] leading-[1.75]">{why}</p>}
        {actives.length > 0 && (
          <div className="mt-[16px] flex flex-wrap items-center gap-[10px]">
            <span className="text-[12px] font-bold tracking-[1.5px]">{text('keyActives')}</span>
            {actives.map((tag) => (
              <span key={tag} className="rounded-full bg-blush px-[14px] py-[8px] text-[12px] font-semibold">
                {copy.actives[tag]?.[lang] ?? ''}
              </span>
            ))}
          </div>
        )}
        {pregnancyNote && (
          <div role="note" className="mt-[20px] rounded-[16px] border-[1.5px] border-solid border-wine p-[18px] text-[14px] leading-[1.7]">
            <strong>{text('safetyCallout')}. </strong>
            {copy.notes.pregnancyRetinoidFree[lang]}
          </div>
        )}
      </section>

      <section aria-labelledby="quiz-routine">
        <h3 id="quiz-routine" className={cx('m-0 text-[28px]', headingClass)}>{text('routine')}</h3>
        <p className="m-0 mt-[6px] text-[14px]">{text('routineIntro')}</p>
        <RoutineList title={text('am')} slots={AM_SLOTS} steps={result.routine.AM} lang={lang} runtime={runtime} profile={result.profile} noticeFor={noticeFor} onAdd={addOne} />
        <RoutineList title={text('pm')} slots={PM_SLOTS} steps={result.routine.PM} lang={lang} runtime={runtime} profile={result.profile} noticeFor={noticeFor} onAdd={addOne} />
        <section className="mt-[28px]">
          <div className="flex flex-wrap items-baseline gap-x-[12px]">
            <h4 className={cx('m-0 text-[24px]', headingClass)}>{text('weeklyTitle')}</h4>
            <span className="text-[13px] text-muted">{text('weeklyFrequency')}</span>
          </div>
          <div className="mt-[14px]">
            {result.routine.weekly === null ? (
              <EmptyStep slot="weekly" lang={lang} runtime={runtime} />
            ) : (
              <StepCard step={result.routine.weekly} lang={lang} runtime={runtime} profile={result.profile} notice={noticeFor(result.routine.weekly.product)} onAdd={addOne} />
            )}
          </div>
        </section>
      </section>

      <section aria-label={text('routineTotal')} className="rounded-[24px] bg-wine p-[28px] text-cream [--focus-ring:var(--color-petal)]">
        <p className="m-0 text-[12px] font-bold tracking-[2.5px] text-petal">{text('routineTotal')}</p>
        <p className="m-0 mt-[6px] text-[28px]">
          <bdi className={headingClass}>{formatPrice(total)}</bdi>
          <span className="text-[14px]"> · {products.length === 1 ? text('productCountOne') : fill(text('productCount'), { count: products.length })}</span>
        </p>
        <div className="mt-[18px] flex flex-wrap gap-[12px]">
          {hasSteps && (
            <PillButton variant="petal" onClick={addFullRoutine} className="min-h-[52px] px-[30px] text-[13px] tracking-[1.5px]">
              {text('addFullRoutine')}
            </PillButton>
          )}
          <PillButton variant="outlineLight" onClick={onRetake} className="bg-transparent min-h-[52px] px-[30px] text-[13px] tracking-[1.5px]">
            {text('retakeQuiz')}
          </PillButton>
          <PillLink to="/shop" variant="outlineLight" className="min-h-[52px] px-[30px] text-[13px] tracking-[1.5px]">
            {text('shopAll')}
          </PillLink>
        </div>
        <VisuallyHidden live>{status.kind === 'added' ? EXTRA_COPY.addedToCart[lang] : ''}</VisuallyHidden>
        {status.kind === 'full' && status.productId === null && (
          <p role="alert" className="m-0 mt-[12px] text-[13px] font-semibold">{EXTRA_COPY.cartFull[lang]}</p>
        )}
      </section>

      {claims.quizResultTimelines && (
        <section aria-labelledby="quiz-expect" className="rounded-[18px] border-[1.5px] border-solid border-petal p-[22px]">
          <h3 id="quiz-expect" className={cx('m-0 text-[22px]', headingClass)}>{text('whatToExpect')}</h3>
          <p className="m-0 mt-[8px] text-[15px] leading-[1.75]">{copy.forecast[result.persona][lang]}</p>
        </section>
      )}

      {otherNotes.length > 0 && (
        <section aria-labelledby="quiz-notes">
          <h3 id="quiz-notes" className={cx('m-0 text-[22px]', headingClass)}>{text('notesTitle')}</h3>
          <ul className="m-0 mt-[10px] grid list-disc gap-[8px] ps-[22px] text-[14px] leading-[1.7]">
            {otherNotes.map((note) => (
              <li key={note}>{copy.notes[note][lang]}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="m-0 text-[13px] leading-[1.7] text-muted">{text('infoDisclaimer')}</p>
    </div>
  );
}
