import { useEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface DrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** Accessible name of the dialog. */
  readonly label: string;
  /** `right` = side panel (cart, wishlist); `full` = full-screen sheet (search). */
  readonly placement?: 'right' | 'full';
  /** Element to focus on open instead of the panel itself (for example the search field). */
  readonly initialFocus?: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

/**
 * Modal panel: right-hand drawer (cart, wishlist) or full-screen sheet (search). While open: focus moves inside and is trapped,
 * Escape and the backdrop close it, the page behind does not scroll, and focus returns to
 * whatever opened it.
 */
export function Drawer({ open, onClose, label, placement = 'right', initialFocus, children }: DrawerProps) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (initialFocus?.current ?? panel.current)?.focus();
    // A button that removes its own row (Remove, Move to cart) unmounts while focused and focus
    // drops to <body>, outside the key handler. Pull it back onto the panel so Escape and Tab work.
    const node = panel.current;
    const observer = new MutationObserver(() => {
      if (node !== null && !node.contains(document.activeElement)) {
        node.focus();
      }
    });
    if (node !== null) {
      observer.observe(node, { childList: true, subtree: true });
    }
    return () => {
      observer.disconnect();
      document.body.style.overflow = previousOverflow;
      // The page did not move while the panel was open, and a menu link may be scrolling it to a section.
      opener?.focus({ preventScroll: true });
    };
  }, [open, initialFocus]);

  if (!open) {
    return null;
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || panel.current === null) {
      return;
    }
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (first === undefined || last === undefined) {
      event.preventDefault();
      return;
    }
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div role="presentation" className="fixed inset-0 z-50 flex justify-end" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-wine-deep/50" aria-hidden="true" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={
          placement === 'full'
            ? 'relative flex h-full w-full flex-col overflow-y-auto bg-cream font-body text-wine'
            : 'relative flex h-full w-full max-w-[448px] flex-col overflow-y-auto bg-cream font-body text-wine'
        }
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
