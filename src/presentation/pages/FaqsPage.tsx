import { Accordion } from '../components/Accordion.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { PillLink } from '../components/Pill.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { PageColumn } from './info/InfoSections.tsx';

/** `/faqs`: questions as native disclosures (keyboard and screen-reader friendly). */
export function FaqsPage() {
  const { pages } = useServices();
  usePageTitle('FAQs');
  return (
    <PageShell footer="full">
      <PageHero crumb="FAQS" eyebrow="questions" title="FAQs" />
      <PageColumn>
        <div className="mb-[40px] border-t border-petal">
          {pages.faqs.map((faq, index) => (
            <Accordion key={faq.question} title={faq.question} defaultOpen={index === 0}>
              <p className="m-0 mt-[12px] text-[15px] leading-[1.8]">{faq.answer}</p>
            </Accordion>
          ))}
        </div>
        <PillLink to="/contact" variant="outline" className="min-h-[52px] px-[30px] text-[13px] tracking-[2px]">ASK US ANYTHING</PillLink>
      </PageColumn>
    </PageShell>
  );
}
