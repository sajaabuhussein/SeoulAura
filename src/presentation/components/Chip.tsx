import type { ReactNode } from 'react';

import { cx } from '../cx.ts';

/** `blush` = skin type, `outline` = ingredient, `step` = quiz stage chip. */
export type ChipVariant = 'blush' | 'outline' | 'step';

const VARIANT: Readonly<Record<ChipVariant, string>> = {
  blush: 'px-[14px] py-[8px] bg-blush text-[12px] font-semibold',
  outline: 'px-[14px] py-[8px] border-[1.5px] border-solid border-wine text-[12px] font-semibold',
  step: 'px-[16px] py-[9px] border-[1.5px] border-solid border-wine text-[12px] font-semibold',
};

/** Static pill label. */
export function Chip({ variant, children }: { readonly variant: ChipVariant; readonly children: ReactNode }) {
  return <span className={cx('rounded-full', VARIANT[variant])}>{children}</span>;
}
