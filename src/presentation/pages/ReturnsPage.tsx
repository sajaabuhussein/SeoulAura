import { PageHero } from '../components/PageHero.tsx';
import { PillLink } from '../components/Pill.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { InfoSections, PageColumn } from './info/InfoSections.tsx';

/** `/returns`: the return policy (7 days from delivery). */
export function ReturnsPage() {
  const { pages } = useServices();
  usePageTitle('Returns & exchanges');
  return (
    <PageShell footer="full">
      <PageHero crumb="RETURNS" eyebrow="returns" title="Returns & Exchanges" />
      <PageColumn>
        <InfoSections sections={pages.returns} />
        <PillLink to="/contact" variant="outline" className="min-h-[52px] px-[30px] text-[13px] tracking-[2px]">CONTACT US</PillLink>
      </PageColumn>
    </PageShell>
  );
}
