import { Link } from 'react-router';

import { WaveEdge } from './WaveEdge.tsx';

interface PageHeroProps {
  /** Last breadcrumb item, e.g. "BRANDS" (the first is always HOME). */
  readonly crumb: string;
  /** Script line above the heading. */
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle?: string;
}

/** Blush header band with breadcrumb, script eyebrow, heading and a scalloped bottom edge (same as Shop). */
export function PageHero({ crumb, eyebrow, title, subtitle }: PageHeroProps) {
  return (
    <section className="relative bg-blush">
      <div className="mx-auto box-border max-w-[1240px] px-[32px] pb-[76px] pt-[56px] text-center">
        <div className="text-[12px] font-semibold tracking-[3px]">
          <Link to="/" className="no-underline">HOME</Link> · {crumb}
        </div>
        <div className="mt-[18px] font-script text-[44px] leading-none">{eyebrow}</div>
        <h1 className="m-0 mt-[4px] font-display text-[64px] font-normal leading-none tracking-[-1.5px]">{title}</h1>
        {subtitle !== undefined && (
          <p className="mx-auto mb-0 mt-[16px] max-w-[520px] text-[15px] leading-[1.7]">{subtitle}</p>
        )}
      </div>
      <WaveEdge n={24} h={28} base={14} amp={11} fill="#FBF5F0" className="absolute bottom-[-1px] left-0 block" />
    </section>
  );
}
