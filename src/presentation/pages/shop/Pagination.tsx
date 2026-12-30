import { Link } from 'react-router';

import { cx } from '../../cx.ts';
import { RESULTS_PAGINATION_ID, SCROLL_TO_RESULTS } from '../../layout/ScrollManager.tsx';
import { visualSection } from '../../visual/tag.ts';
import { pageWindow } from './shopCopy.ts';

const CIRCLE = 'box-border flex h-[44px] w-[44px] items-center justify-center rounded-[22px] font-bold no-underline';

interface PaginationProps {
  readonly page: number;
  readonly pageCount: number;
  /** Query string (with `?`) that opens the given page, keeping every filter. */
  readonly hrefFor: (page: number) => string;
}

/** Numbered pages with previous/next arrows; renders nothing for a single page. */
export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) {
    return null;
  }
  const numbers = pageWindow(page, pageCount);
  const first = numbers[0] ?? 1;
  const last = numbers[numbers.length - 1] ?? pageCount;
  const outline = cx(CIRCLE, 'border-[1.5px] border-solid border-wine');
  return (
    <nav id={RESULTS_PAGINATION_ID} {...visualSection('pagination')} aria-label="Pages" className="mt-[56px] flex justify-center gap-[8px]">
      {page > 1 && (
        <Link to={hrefFor(page - 1)} state={SCROLL_TO_RESULTS} aria-label="Previous page" className={cx(outline, 'text-[16px]')}>←</Link>
      )}
      {first > 1 && <span aria-hidden="true" className="flex h-[44px] items-center">…</span>}
      {numbers.map((number) =>
        number === page ? (
          <Link key={number} to={hrefFor(number)} state={SCROLL_TO_RESULTS} aria-current="page" className={cx(CIRCLE, 'bg-wine text-[14px] text-cream')}>
            {number}
          </Link>
        ) : (
          <Link key={number} to={hrefFor(number)} state={SCROLL_TO_RESULTS} className={cx(outline, 'text-[14px]')}>{number}</Link>
        ),
      )}
      {last < pageCount && <span aria-hidden="true" className="flex h-[44px] items-center">…</span>}
      {page < pageCount && (
        <Link to={hrefFor(page + 1)} state={SCROLL_TO_RESULTS} aria-label="Next page" className={cx(outline, 'text-[16px]')}>→</Link>
      )}
    </nav>
  );
}
