import { EXPRESS_DELIVERY, FREE_DELIVERY_OVER, STANDARD_DELIVERY } from '../../domain/cart/cart.ts';

/** Outbound contact links and store text shared by several pages. All values are constants. */
export const INSTAGRAM_URL = 'https://instagram.com/seoulauraofficial';
export const INSTAGRAM_HANDLE = '@seoulauraofficial';
export const WHATSAPP_URL = 'https://wa.me/96178970271';
export const WHATSAPP_PHONE = '+961 78 970 271';
/** The same number in dialable form for `tel:` links. */
export const WHATSAPP_PHONE_TEL = '+96178970271';

/** Approved answer Q1: returns are accepted for 7 days everywhere. */
export const RETURN_DAYS = 7;

export const ANNOUNCEMENT = 'FREE DELIVERY IN LEBANON ON ORDERS OVER $50 · CASH ON DELIVERY';

const usd = (amount: number): string => `$${amount.toFixed(2)}`;

/** Delivery prices as shown to visitors, derived from the cart rules so copy and totals cannot drift apart. */
export const STANDARD_DELIVERY_TEXT = usd(STANDARD_DELIVERY);
export const DELIVERY_OPTION_LINES: readonly string[] = [
  `Standard Delivery: ${usd(STANDARD_DELIVERY)} (Free on orders over $${String(FREE_DELIVERY_OVER)})`,
  `Express Delivery (Beirut & South Lebanon): ${usd(EXPRESS_DELIVERY)} (Next day)`,
];
