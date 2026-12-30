import type { ReactNode } from 'react';

interface AccordionProps {
  readonly title: string;
  readonly defaultOpen?: boolean;
  readonly children: ReactNode;
}

/** Native `<details>` disclosure styled like the Product page accordions (keyboard and SR friendly). */
export function Accordion({ title, defaultOpen = false, children }: AccordionProps) {
  return (
    <details open={defaultOpen} className="border-b border-petal py-[18px]">
      <summary className="min-h-[28px] cursor-pointer font-display text-[21px]">{title}</summary>
      {children}
    </details>
  );
}
