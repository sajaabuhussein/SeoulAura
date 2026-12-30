import { useState } from 'react';

/** Dismissible notice shown when the browser refused to save (private mode, full storage). */
export function StorageNote({ children }: { readonly children: string }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) {
    return null;
  }
  return (
    <div role="status" className="mx-[24px] mt-[16px] flex items-start justify-between gap-[12px] rounded-[12px] bg-blush px-[16px] py-[12px] text-[13px] leading-[1.5]">
      <span>{children}</span>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
        }}
        className="cursor-pointer border-0 bg-transparent p-0 text-[12px] font-bold tracking-[1px] text-wine underline"
      >
        DISMISS
      </button>
    </div>
  );
}
