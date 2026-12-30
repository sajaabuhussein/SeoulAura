import { useState } from 'react';

import { cx } from '../cx.ts';

/** Shapes of the arch-topped image wells used across the design. */
export type ArchVariant = 'card' | 'hero' | 'product' | 'thumb';

const FRAME: Readonly<Record<ArchVariant, string>> = {
  card: 'w-full aspect-[4/5] rounded-[160px_160px_18px_18px]',
  hero: 'w-full aspect-[4/5] rounded-[999px_999px_20px_20px]',
  product: 'w-full aspect-[1/1] rounded-[270px_270px_20px_20px]',
  thumb: 'flex-none w-[96px] h-[112px] rounded-[48px_48px_12px_12px]',
};

const PHOTO: Readonly<Record<ArchVariant, string>> = {
  card: 'object-contain p-[8%] bg-white border-[1.5px] border-solid border-petal',
  hero: 'object-cover object-[50%_20%] bg-[#8A1E2E]',
  product: 'object-contain p-[8%] bg-white border-[1.5px] border-solid border-petal',
  thumb: 'object-contain p-[8%] bg-white border-[1.5px] border-solid border-petal',
};

interface ArchImageProps {
  /** `undefined` (a known-wrong or missing URL) goes straight to the fallback. */
  readonly src: string | undefined;
  readonly alt: string;
  readonly variant: ArchVariant;
  /** Text on the fallback tile, e.g. the brand name. */
  readonly fallbackLabel: string;
  /** Above-the-fold image: loads eagerly with high priority. */
  readonly eager?: boolean;
}

/**
 * Arch-shaped product/brand/hero photo. Third-party hot-linked photos can break, so on error
 * (or with no URL) the same box shows a blush tile with the label; the layout never shifts.
 */
export function ArchImage({ src, alt, variant, fallbackLabel, eager = false }: ArchImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | undefined>(undefined);
  const failed = src === undefined || failedSrc === src;
  const frame = cx('box-border block', FRAME[variant]);
  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cx(frame, 'flex items-center justify-center bg-blush p-[8%] text-center font-display text-[18px] leading-[1.2] text-wine border-[1.5px] border-solid border-petal')}
      >
        {fallbackLabel}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      fetchPriority={eager ? 'high' : 'auto'}
      onError={() => {
        setFailedSrc(src);
      }}
      className={cx(frame, PHOTO[variant])}
    />
  );
}
