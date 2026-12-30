import { useState } from 'react';
import { Link } from 'react-router';

import { MAX_QTY } from '../../domain/cart/cart.ts';
import { formatPrice } from '../../domain/format.ts';
import type { Product } from '../../domain/catalog/types.ts';
import { ArchImage } from '../components/ArchImage.tsx';
import { Drawer } from '../components/Drawer.tsx';
import { PillButton, PillLink } from '../components/Pill.tsx';
import { useOverlay } from '../overlays.tsx';
import { useServices } from '../services.tsx';
import { useCart } from '../stores/useCart.ts';
import { useWishlist } from '../stores/useWishlist.ts';
import { DrawerHeader } from './DrawerHeader.tsx';
import { StorageNote } from './StorageNote.tsx';

function WishlistRow({ product, onClose, onRefused }: { readonly product: Product; readonly onClose: () => void; readonly onRefused: (message: string) => void }) {
  const cart = useCart();
  const wishlist = useWishlist();
  const href = `/product/${product.id}`;

  const moveToCart = (): void => {
    // A line already at the per-item limit accepts nothing; adding would "succeed" and lose the saved item.
    const inCart = cart.lines.find((line) => line.productId === product.id)?.qty ?? 0;
    if (inCart >= MAX_QTY) {
      onRefused(`You already have the maximum of ${String(MAX_QTY)} of this item in your cart.`);
    } else if (cart.add(product.id, 1).ok) {
      wishlist.toggle(product.id);
    } else {
      onRefused(CART_FULL);
    }
  };

  return (
    <li className="flex gap-[16px] border-b border-petal py-[20px]">
      <Link to={href} onClick={onClose} aria-hidden="true" tabIndex={-1} className="flex-none">
        <ArchImage src={product.image} alt={`${product.brand} ${product.displayName}`} variant="thumb" fallbackLabel={product.brand} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="text-[11px] font-bold tracking-[2.5px]">{product.brand.toUpperCase()}</div>
        <Link to={href} onClick={onClose} className="mt-[4px] font-display text-[18px] leading-[1.25] no-underline">
          {product.displayName}
        </Link>
        <div className="mt-[4px] text-[16px] font-bold">{formatPrice(product.price)}</div>
        <div className="mt-auto flex flex-wrap items-center gap-[14px] pt-[12px]">
          <PillButton variant="primary" onClick={moveToCart} className="min-h-[40px] px-[18px] text-[12px] tracking-[1.5px]">
            MOVE TO CART
          </PillButton>
          <button
            type="button"
            aria-label={`Remove ${product.displayName} from wishlist`}
            onClick={() => {
              wishlist.toggle(product.id);
            }}
            className="cursor-pointer border-0 bg-transparent p-0 text-[12px] font-bold tracking-[1.5px] text-wine underline"
          >
            REMOVE
          </button>
        </div>
      </div>
    </li>
  );
}

const CART_FULL = 'Your cart is full. Remove an item before adding another.';

/** Right-hand wishlist drawer: saved products with "move to cart" and remove; empty state with a way back to the shop. */
export function WishlistDrawer() {
  const { close } = useOverlay();
  const { catalog } = useServices();
  const wishlist = useWishlist();
  const [refusal, setRefusal] = useState<string | null>(null);
  const byId = new Map(catalog.products.map((product) => [product.id, product] as const));
  const saved = wishlist.ids.flatMap((id) => byId.get(id) ?? []);

  return (
    <Drawer open onClose={close} label="Your wishlist">
      <DrawerHeader title="Your Wishlist" closeLabel="Close wishlist" onClose={close} />
      {wishlist.unavailableItems && <StorageNote>Some saved items are no longer available.</StorageNote>}
      {!wishlist.persisted && <StorageNote>Your wishlist won&apos;t be saved on this device.</StorageNote>}
      {saved.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-[12px] px-[32px] py-[48px] text-center">
          <h3 className="m-0 font-display text-[26px] font-normal">Your wishlist is empty.</h3>
          <p className="m-0 text-[15px] leading-[1.7]">Save your favorites here!</p>
          <PillLink to="/shop" variant="primary" onClick={close} className="mt-[16px] box-border min-h-[52px] w-full justify-center px-[30px] text-[13px] tracking-[2px]">
            CONTINUE BROWSING
          </PillLink>
        </div>
      ) : (
        <>
          {refusal !== null && (
            <p role="alert" className="m-0 mx-[24px] mt-[16px] text-[13px] font-semibold">
              {refusal}
            </p>
          )}
          <ul className="m-0 flex-1 list-none px-[24px] py-0">
            {saved.map((product) => (
              <WishlistRow
                key={product.id}
                product={product}
                onClose={close}
                onRefused={setRefusal}
              />
            ))}
          </ul>
        </>
      )}
    </Drawer>
  );
}
