import { InstagramIcon, WhatsAppIcon } from '../components/icons.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, WHATSAPP_PHONE, WHATSAPP_PHONE_TEL, WHATSAPP_URL } from '../content/copy.ts';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { PageColumn } from './info/InfoSections.tsx';

const CHANNEL = 'flex items-center gap-[16px] text-wine no-underline';
const CHANNEL_ICON = 'flex h-[48px] w-[48px] flex-none items-center justify-center rounded-full bg-white';

/** `/contact`: Instagram, WhatsApp, phone and location. */
export function ContactPage() {
  const { pages } = useServices();
  usePageTitle('Contact us');
  return (
    <PageShell footer="full">
      <PageHero crumb="CONTACT" eyebrow="say hello" title="Contact Us" />
      <PageColumn>
        <p className="m-0 text-[15px] leading-[1.8]">{pages.contactIntro}</p>
        <ul className="m-0 mt-[28px] grid list-none gap-[20px] rounded-[24px] bg-blush p-[28px]">
          <li>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={CHANNEL}>
              <span className={CHANNEL_ICON}><WhatsAppIcon /></span>
              <span>
                <span className="block text-[11px] font-bold tracking-[2.5px]">WHATSAPP</span>
                <span className="block text-[16px] font-semibold">{WHATSAPP_PHONE}</span>
              </span>
            </a>
          </li>
          <li>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={CHANNEL}>
              <span className={CHANNEL_ICON}><InstagramIcon color="#6E0F1C" /></span>
              <span>
                <span className="block text-[11px] font-bold tracking-[2.5px]">INSTAGRAM</span>
                <span className="block text-[16px] font-semibold">{INSTAGRAM_HANDLE}</span>
              </span>
            </a>
          </li>
          <li>
            <a href={`tel:${WHATSAPP_PHONE_TEL}`} className={CHANNEL}>
              <span className={CHANNEL_ICON} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
                </svg>
              </span>
              <span>
                <span className="block text-[11px] font-bold tracking-[2.5px]">PHONE</span>
                <span className="block text-[16px] font-semibold">{WHATSAPP_PHONE}</span>
              </span>
            </a>
          </li>
          <li className="flex items-center gap-[16px]">
            <span className={CHANNEL_ICON} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
            </span>
            <span>
              <span className="block text-[11px] font-bold tracking-[2.5px]">LOCATION</span>
              <span className="block text-[16px] font-semibold">{pages.location}</span>
            </span>
          </li>
        </ul>
      </PageColumn>
    </PageShell>
  );
}
