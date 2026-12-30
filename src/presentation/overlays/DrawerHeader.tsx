import { CloseIcon } from '../components/icons.tsx';

interface DrawerHeaderProps {
  readonly title: string;
  readonly closeLabel: string;
  readonly onClose: () => void;
}

/** Title row shared by the cart, wishlist and menu drawers. */
export function DrawerHeader({ title, closeLabel, onClose }: DrawerHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-petal px-[24px] py-[18px]">
      <h2 className="m-0 font-display text-[28px] font-normal leading-none">{title}</h2>
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center border-0 bg-transparent text-wine"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
