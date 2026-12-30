import { Link } from 'react-router';

import { deliveryHint, priceCart, type PricedLine } from '../../domain/cart/cart.ts';
import { formatPrice } from '../../domain/format.ts';
import { ArchImage } from '../components/ArchImage.tsx';
import { Drawer } from '../components/Drawer.tsx';
import { PillLink } from '../components/Pill.tsx';
import { QuantityStepper } from '../components/QuantityStepper.tsx';
import { STANDARD_DELIVERY_TEXT } from '../content/copy.ts';
import { useOverlay } from '../overlays.tsx';
import { useServices } from '../services.tsx';
import { useCart } from '../stores/useCart.ts';
import { DrawerHeader } from './DrawerHeader.tsx';
import { StorageNote } from './StorageNote.tsx';

const LINK_PILL = 'box-border min-h-[52px] justify-center px-[30px] text-[13px] tracking-[2px]';

function CartLineRow({ line, onClose }: { readonly line: PricedLine; readonly onClose: () => void }) {
  const cart = useCart();
  const { product } = line;
  const href = `/product/${product.id}`;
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
        <div className="mt-[4px] text-[13px] text-muted">{formatPrice(product.price)} each</div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-[10px] pt-[12px]">
          <QuantityStepper
            name={product.displayName}
            qty={line.qty}
            onChange={(qty) => {
              cart.setQty(product.id, qty);
            }}
          />
          <span className="text-[16px] font-bold">{formatPrice(line.lineCents / 100)}</span>
        </div>
        <button
          type="button"
          aria-label={`Remove ${product.displayName} from cart`}
          onClick={() => {
            cart.remove(product.id);
          }}
          className="mt-[10px] cursor-pointer self-start border-0 bg-transparent p-0 text-[12px] font-bold tracking-[1.5px] text-wine underline"
        >
          REMOVE
        </button>
      </div>
    </li>
  );
}

/** Right-hand cart drawer: lines, subtotal, delivery hint and the checkout link; empty state when nothing is in the cart. */
export function CartDrawer() {
  const { close } = useOverlay();
  const { catalog } = useServices();
  const cart = useCart();
  const priced = priceCart(cart.lines, catalog.products);
  const delivery = deliveryHint(priced.subtotalCents);
  const isEmpty = priced.lines.length === 0;

  return (
    <Drawer open onClose={close} label="Your cart">
      <DrawerHeader title="Your Cart" closeLabel="Close cart" onClose={close} />
      {cart.unavailableItems && <StorageNote>Some saved items are no longer available.</StorageNote>}
      {!cart.persisted && <StorageNote>Your cart won&apos;t be saved on this device.</StorageNote>}
      {isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-[12px] px-[32px] py-[48px] text-center">
          <h3 className="m-0 font-display text-[26px] font-normal">Your cart is empty</h3>
          <p className="m-0 text-[15px] leading-[1.7]">Looks like you haven&apos;t found your perfect glow yet.</p>
          <div className="mt-[16px] flex w-full flex-col gap-[12px]">
            <PillLink to="/shop" variant="primary" onClick={close} className={LINK_PILL}>SHOP NOW</PillLink>
            <PillLink to="/quiz" variant="outline" onClick={close} className={LINK_PILL}>TAKE THE QUIZ</PillLink>
          </div>
        </div>
      ) : (
        <>
          <ul className="m-0 flex-1 list-none px-[24px] py-0">
            {priced.lines.map((line) => (
              <CartLineRow key={line.product.id} line={line} onClose={close} />
            ))}
          </ul>
          <div className="border-t border-petal bg-blush px-[24px] py-[20px]">
            <div className="flex items-baseline justify-between">
              <span className="text-[12px] font-bold tracking-[2.5px]">SUBTOTAL</span>
              <span className="font-display text-[26px]">{formatPrice(priced.subtotal)}</span>
            </div>
            <p className="m-0 mt-[8px] text-[13px] leading-[1.6]">
              {delivery.isFree
                ? 'Standard delivery is free on this order.'
                : `Standard delivery ${STANDARD_DELIVERY_TEXT}. Add ${formatPrice(delivery.amountToFree)} more for free delivery.`}
            </p>
            <PillLink to="/checkout" variant="primary" onClick={close} className={`mt-[16px] w-full ${LINK_PILL}`}>
              CHECKOUT
            </PillLink>
          </div>
        </>
      )}
    </Drawer>
  );
}
