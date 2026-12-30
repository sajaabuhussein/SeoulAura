import { ANNOUNCEMENT } from '../content/copy.ts';
import { visualSection } from '../visual/tag.ts';

export function AnnouncementBar() {
  return (
    <div {...visualSection('announce')} className="bg-wine-deep px-[16px] py-[11px] text-center text-[11px] font-semibold tracking-[3px] text-cream">
      {ANNOUNCEMENT}
    </div>
  );
}
