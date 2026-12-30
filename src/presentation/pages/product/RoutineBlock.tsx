import { Link } from 'react-router';

import type { Product } from '../../../domain/catalog/types.ts';
import { pairRoutine } from '../../../domain/catalog/routine.ts';
import { formatPrice } from '../../../domain/format.ts';
import { ArchImage } from '../../components/ArchImage.tsx';
import { visualSection } from '../../visual/tag.ts';

interface RoutineBlockProps {
  readonly product: Product;
  readonly catalog: readonly Product[];
}

/** "Complete your routine": up to three other products, one per routine step. Hidden when none fit. */
export function RoutineBlock({ product, catalog }: RoutineBlockProps) {
  const picks = pairRoutine(product, catalog);
  if (picks.length === 0) {
    return null;
  }
  return (
    <section {...visualSection('routine')} aria-label="Complete your routine" className="bg-blush px-[32px] py-[80px]">
      <div className="mx-auto max-w-[1176px]">
        <div className="font-script text-[40px] leading-none">pairs beautifully with</div>
        <h2 className="m-0 mt-[4px] font-display text-[46px] font-normal leading-none tracking-[-1px]">Complete your routine</h2>
        <div className="mt-[36px] grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-[20px]">
          {picks.map(({ step, label, product: pick }) => (
            <Link key={pick.id} to={`/product/${pick.id}`} className="flex items-center gap-[18px] rounded-[24px] bg-cream p-[16px] no-underline">
              <ArchImage src={pick.image} alt={`${pick.brand} ${pick.displayName}`} variant="thumb" fallbackLabel={pick.brand} />
              <div className="min-w-0">
                <div className="text-[11px] font-bold tracking-[2px]">{`STEP ${String(step)} · ${label.toUpperCase()}`}</div>
                <div className="mt-[6px] font-display text-[19px] leading-[1.2]">{`${pick.brand} ${pick.displayName}`}</div>
                <div className="mt-[6px] text-[15px] font-bold">{formatPrice(pick.price)}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
