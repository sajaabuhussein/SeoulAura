import type { ReactNode } from 'react';

import type { InfoSection } from '../../../data/catalog/pageContent.ts';

/** URL fragment for a heading ("Order Tracking" becomes "order-tracking"). */
export function sectionId(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Narrow reading column used by every text page. */
export function PageColumn({ children }: { readonly children: ReactNode }) {
  return <div className="mx-auto box-border max-w-[760px] px-[32px] pb-[96px] pt-[48px]">{children}</div>;
}

/** Headed sections of text with optional bullet lists. */
export function InfoSections({ sections }: { readonly sections: readonly InfoSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.heading} id={sectionId(section.heading)} aria-labelledby={`${sectionId(section.heading)}-title`} className="mb-[40px] scroll-mt-[24px]">
          <h2 id={`${sectionId(section.heading)}-title`} className="m-0 font-display text-[30px] font-normal leading-[1.15]">
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="m-0 mt-[14px] text-[15px] leading-[1.8]">{paragraph}</p>
          ))}
          {section.bullets.length > 0 && (
            <ul className="m-0 mt-[14px] grid list-disc gap-[8px] ps-[22px] text-[15px] leading-[1.7]">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}
