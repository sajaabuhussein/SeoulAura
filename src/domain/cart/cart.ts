import { err, ok, type Result } from '../result.ts';
import { toCents } from '../format.ts';
import type { Product } from '../catalog/types.ts';

export const MIN_QTY = 1;
export const MAX_QTY = 10;
export const MAX_LINES = 50;

/** Delivery rules, USD. Standard is free for subtotals over {@link FREE_DELIVERY_OVER}. */
export const STANDARD_DELIVERY = 3;
export const FREE_DELIVERY_OVER = 50;
export const EXPRESS_DELIVERY = 6;

/** A cart line holds only an id and a quantity; prices are always read from the catalog. */
export interface CartLine {
  readonly productId: string;
  /** Integer in {@link MIN_QTY}..{@link MAX_QTY}. */
  readonly qty: number;
}

export interface CartError { readonly code: 'cart_full' }

/** Forces a quantity to an integer within bounds; non-finite input becomes the minimum. */
export function clampQty(qty: number): number {
  return Number.isFinite(qty) ? Math.min(MAX_QTY, Math.max(MIN_QTY, Math.trunc(qty))) : MIN_QTY;
}

/**
 * Adds `qty` of a product. An existing line is merged (quantity capped at {@link MAX_QTY});
 * a new line is refused with `cart_full` once {@link MAX_LINES} lines exist.
 */
export function addToCart(
  lines: readonly CartLine[],
  productId: string,
  qty: number = MIN_QTY,
): Result<readonly CartLine[], CartError> {
  const existing = lines.find((line) => line.productId === productId);
  if (existing !== undefined) {
    return ok(
      lines.map((line) =>
        line === existing ? { productId, qty: clampQty(line.qty + clampQty(qty)) } : line,
      ),
    );
  }
  if (lines.length >= MAX_LINES) {
    return err({ code: 'cart_full' });
  }
  return ok([...lines, { productId, qty: clampQty(qty) }]);
}

/** Sets a line's quantity (clamped). Unknown ids leave the cart unchanged. */
export function setQty(lines: readonly CartLine[], productId: string, qty: number): readonly CartLine[] {
  return lines.map((line) => (line.productId === productId ? { productId, qty: clampQty(qty) } : line));
}

export function removeFromCart(lines: readonly CartLine[], productId: string): readonly CartLine[] {
  return lines.filter((line) => line.productId !== productId);
}

/** Total number of items, for the header badge. */
export function cartCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

/** A cart line joined with its catalog product. */
export interface PricedLine {
  readonly product: Product;
  readonly qty: number;
  /** Line total in cents. */
  readonly lineCents: number;
}

export interface PricedCart {
  readonly lines: readonly PricedLine[];
  /** Product ids that are no longer in the catalog (dropped from `lines`). */
  readonly missingIds: readonly string[];
  /** Sum of line totals in cents (exact; no floating point drift). */
  readonly subtotalCents: number;
  readonly subtotal: number;
}

/** Prices a cart against the catalog; the stored cart never carries prices. */
export function priceCart(lines: readonly CartLine[], catalog: readonly Product[]): PricedCart {
  const byId = new Map(catalog.map((product) => [product.id, product] as const));
  const priced: PricedLine[] = [];
  const missingIds: string[] = [];
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (product === undefined) {
      missingIds.push(line.productId);
    } else {
      priced.push({ product, qty: line.qty, lineCents: toCents(product.price) * line.qty });
    }
  }
  const subtotalCents = priced.reduce((sum, line) => sum + line.lineCents, 0);
  return { lines: priced, missingIds, subtotalCents, subtotal: subtotalCents / 100 };
}

export interface DeliveryHint {
  /** Standard delivery fee in USD (0 when free). */
  readonly fee: number;
  readonly isFree: boolean;
  /** How much more to spend for free delivery (0 when already free). */
  readonly amountToFree: number;
}

/** Standard delivery: $3, free over $50 (strictly over). */
export function deliveryHint(subtotalCents: number): DeliveryHint {
  const isFree = subtotalCents > FREE_DELIVERY_OVER * 100;
  return {
    fee: isFree ? 0 : STANDARD_DELIVERY,
    isFree,
    amountToFree: isFree ? 0 : (FREE_DELIVERY_OVER * 100 - subtotalCents) / 100,
  };
}
