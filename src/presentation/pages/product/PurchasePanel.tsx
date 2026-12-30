import { useState } from 'react';

import { MAX_QTY, MIN_QTY } from '../../../domain/cart/cart.ts';
import { formatPrice } from '../../../domain/format.ts';
import type { Product } from '../../../domain/catalog/types.ts';
import { HeartIcon, InstagramIcon } from '../../components/icons.tsx';
import { VisuallyHidden } from '../../components/VisuallyHidden.tsx';
import { INSTAGRAM_URL } from '../../content/copy.ts';
import { useServices } from '../../services.tsx';
import { useCart } from '../../stores/useCart.ts';
import { useWishlist } from '../../stores/useWishlist.ts';

const STEP_BUTTON = 'h-[52px] w-[52px] cursor-pointer border-0 bg-transparent text-[20px] text-wine aria-disabled:cursor-default';

/** Quantity stepper, add-to-cart button, wishlist heart and the Instagram hand-off link. */
export function PurchasePanel({ product }: { readonly product: Product }) {
  const { features } = useServices();
  const cart = useCart();
  const wishlist = useWishlist();
  const [qty, setQty] = useState(MIN_QTY);
  const [added, setAdded] = useState(false);
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const saved = wishlist.has(product.id);

  const changeQty = (next: number): void => {
    if (next < MIN_QTY || next > MAX_QTY) {
      return;
    }
    setQty(next);
    setAdded(false);
    setNotice(undefined);
  };

  const add = (): void => {
    const inCart = cart.lines.find((line) => line.productId === product.id)?.qty ?? 0;
    const room = MAX_QTY - inCart;
    if (room <= 0) {
      // Nothing can be added: never show the success state, say why instead.
      setAdded(false);
      setNotice(`You already have the maximum of ${String(MAX_QTY)} of this item in your cart.`);
      return;
    }
    const result = cart.add(product.id, qty);
    setAdded(result.ok);
    if (!result.ok) {
      setNotice('Your cart is full. Remove an item before adding another.');
    } else if (qty > room) {
      setNotice(`Only ${String(room)} added: the limit is ${String(MAX_QTY)} of each item.`);
    } else {
      setNotice(undefined);
    }
  };

  const toggleWishlist = (): void => {
    setNotice(wishlist.toggle(product.id) ? undefined : 'Your wishlist is full. Remove an item to save another.');
  };

  return (
    <>
      <div className="mt-[30px] flex w-full flex-wrap gap-[12px]">
        <div role="group" aria-label="Quantity" className="box-border flex h-[56px] items-center rounded-full border-[1.5px] border-solid border-wine">
          <button type="button" aria-label="Decrease quantity" aria-disabled={qty <= MIN_QTY} className={STEP_BUTTON} onClick={() => { changeQty(qty - 1); }}>−</button>
          <span aria-live="polite" className="min-w-[28px] text-center text-[16px] font-bold">{qty}</span>
          <button type="button" aria-label="Increase quantity" aria-disabled={qty >= MAX_QTY} className={STEP_BUTTON} onClick={() => { changeQty(qty + 1); }}>+</button>
        </div>
        <button
          type="button"
          onClick={add}
          className="h-[56px] flex-[1_1_220px] cursor-pointer rounded-full border-0 bg-wine font-body text-[13px] font-bold tracking-[2px] text-cream"
        >
          {added ? 'ADDED TO CART ✓' : `ADD TO CART · ${formatPrice(product.price * qty)}`}
        </button>
        {features.wishlistHeart && (
          <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            onClick={toggleWishlist}
            className="flex h-[56px] w-[56px] flex-none cursor-pointer items-center justify-center rounded-full border-[1.5px] border-solid border-wine bg-transparent p-0 text-wine"
          >
            <HeartIcon filled={saved} />
          </button>
        )}
      </div>
      <VisuallyHidden live>{added ? `${product.displayName} added to your cart` : ''}</VisuallyHidden>
      {notice !== undefined && (
        <p role="alert" className="m-0 mt-[12px] text-[13px] font-semibold">{notice}</p>
      )}
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-[12px] box-border flex min-h-[52px] w-full items-center justify-center gap-[10px] rounded-full border-[1.5px] border-solid border-wine text-[13px] font-bold tracking-[1px] no-underline"
      >
        <InstagramIcon color="#6E0F1C" />
        Order via Instagram DM
      </a>
    </>
  );
}
