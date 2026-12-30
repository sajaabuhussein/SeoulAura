import { PageHero } from '../components/PageHero.tsx';
import { PillLink } from '../components/Pill.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { InfoSections, PageColumn } from './info/InfoSections.tsx';

/** `/shipping`: delivery options and the "Order tracking" section. */
export function ShippingPage() {
  const { pages } = useServices();
  usePageTitle('Shipping policy');
  return (
    <PageShell footer="full">
      <PageHero crumb="SHIPPING" eyebrow="delivery" title="Shipping Policy" />
      <PageColumn>
        <InfoSections sections={pages.shipping} />
        <PillLink to="/contact" variant="outline" className="min-h-[52px] px-[30px] text-[13px] tracking-[2px]">CONTACT US</PillLink>
      </PageColumn>
    </PageShell>
  );
}
