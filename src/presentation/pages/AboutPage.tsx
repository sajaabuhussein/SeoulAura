import { Bow } from '../components/Bow.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { PillLink } from '../components/Pill.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { PageColumn } from './info/InfoSections.tsx';

/** `/about`: the story and the statistics the owner has confirmed. */
export function AboutPage() {
  const { pages } = useServices();
  const { intro, mission, stats } = pages.about;
  usePageTitle('About');
  return (
    <PageShell footer="full">
      <PageHero crumb="ABOUT" eyebrow="our story" title="The Essence of Seoul Aura" />
      <PageColumn>
        <p className="m-0 text-[17px] leading-[1.85]">{intro}</p>
        <p className="m-0 mt-[20px] text-[17px] leading-[1.85]">{mission}</p>
        <ul className="m-0 mt-[40px] grid list-none grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-[20px] p-0">
          {stats.map((stat) => (
            <li key={stat.label} className="rounded-[24px] bg-blush px-[24px] py-[28px] text-center">
              <div className="font-display text-[48px] leading-none">{stat.value}</div>
              <div className="mt-[10px] text-[12px] font-bold tracking-[2.5px]">{stat.label.toUpperCase()}</div>
            </li>
          ))}
        </ul>
      </PageColumn>
      <section className="bg-wine text-cream [--focus-ring:var(--color-petal)]">
        <div className="mx-auto box-border flex max-w-[1240px] flex-col items-center gap-[10px] px-[32px] py-[56px] text-center">
          <Bow />
          <div className="font-script text-[48px] leading-none">handle with love</div>
          <PillLink to="/shop" variant="petal" className="mt-[16px] min-h-[52px] px-[34px] text-[13px] tracking-[2px]">SHOP NOW</PillLink>
        </div>
      </section>
    </PageShell>
  );
}
