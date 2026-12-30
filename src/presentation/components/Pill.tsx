import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

import { cx } from '../cx.ts';

/** Colour treatments of the design's pill buttons. */
export type PillVariant = 'primary' | 'petal' | 'outline' | 'outlineLight';

const BASE = 'inline-flex items-center rounded-full no-underline font-bold';

const VARIANTS: Readonly<Record<PillVariant, string>> = {
  primary: 'border-0 bg-wine text-cream',
  petal: 'border-0 bg-petal text-wine',
  outline: 'border-[1.5px] border-solid border-wine text-wine',
  outlineLight: 'border-[1.5px] border-solid border-petal text-cream',
};

/** Class names for a pill; size (text size, tracking, min-height, padding) comes from the caller. */
export function pillClass(variant: PillVariant, className?: string): string {
  return cx(BASE, VARIANTS[variant], className);
}

type PillLinkProps = Omit<LinkProps, 'className'> & { readonly variant: PillVariant; readonly className?: string };

/** Pill-shaped router link. */
export function PillLink({ variant, className, ...rest }: PillLinkProps) {
  return <Link {...rest} className={pillClass(variant, className)} />;
}

type ExternalPillProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'> & {
  readonly variant: PillVariant;
  readonly className?: string;
};

/** Pill-shaped link that opens another site in a new tab. */
export function PillExternal({ variant, className, children, ...rest }: ExternalPillProps) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...rest} className={pillClass(variant, className)}>
      {children}
    </a>
  );
}

type PillButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  readonly variant: PillVariant;
  readonly className?: string;
};

/** Pill-shaped button. */
export function PillButton({ variant, className, type = 'button', ...rest }: PillButtonProps) {
  return <button type={type} {...rest} className={cx(pillClass(variant, className), 'cursor-pointer font-body')} />;
}
