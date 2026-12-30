import { PageShell } from '../layout/PageShell.tsx';
import { PillLink } from '../components/Pill.tsx';
import { usePageTitle } from '../usePageTitle.ts';

/** Unknown route or unknown product id. */
export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <PageShell footer="full">
      <section className="mx-auto box-border max-w-[1240px] px-[32px] py-[96px] text-center">
        <div className="font-script text-[44px] leading-none">oh no,</div>
        <h1 className="m-0 mt-[4px] font-display text-[64px] font-normal leading-none tracking-[-1.5px]">This page wandered off</h1>
        <p className="mx-auto mb-0 mt-[16px] max-w-[520px] text-[15px] leading-[1.7]">The link may be old or mistyped. Let&apos;s get you back to the glow.</p>
        <div className="mt-[34px] flex flex-wrap justify-center gap-[14px]">
          <PillLink to="/shop" variant="primary" className="min-h-[52px] px-[34px] text-[13px] tracking-[2px]">SHOP NOW</PillLink>
          <PillLink to="/" variant="outline" className="min-h-[52px] px-[30px] text-[13px] tracking-[2px]">HOME</PillLink>
        </div>
      </section>
    </PageShell>
  );
}
