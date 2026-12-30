import { useEffect } from 'react';

const SITE = 'Seoul Aura';

/** Sets the browser tab title for the current page ("Shop all skincare | Seoul Aura"). */
export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title === undefined || title === '' ? SITE : `${title} | ${SITE}`;
  }, [title]);
}
