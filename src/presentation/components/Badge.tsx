import { cx } from '../cx.ts';

export type BadgeKind = 'best' | 'new';
/** `card` overlays the Home card, `shopCard` the Shop card, `inline` sits in the Product column. */
export type BadgePlacement = 'homeCard' | 'shopCard' | 'inline';

const KIND: Readonly<Record<BadgeKind, string>> = {
  best: 'bg-wine text-cream',
  new: 'bg-cream text-wine border-[1.5px] border-solid border-wine',
};

const PLACEMENT: Readonly<Record<BadgePlacement, string>> = {
  homeCard: 'absolute left-[14px] bottom-[14px] px-[12px] py-[7px]',
  shopCard: 'absolute left-[12px] bottom-[12px] px-[11px] py-[6px]',
  inline: 'px-[12px] py-[7px]',
};

/** BEST SELLER (filled) or NEW (outlined) pill. */
export function Badge({ kind, placement }: { readonly kind: BadgeKind; readonly placement: BadgePlacement }) {
  return (
    <span className={cx('rounded-full text-[10px] font-bold tracking-[2px]', KIND[kind], PLACEMENT[placement])}>
      {kind === 'best' ? 'BEST SELLER' : 'NEW'}
    </span>
  );
}
