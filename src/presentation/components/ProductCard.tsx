import { Link } from 'react-router';

import { formatPrice } from '../../domain/format.ts';
import type { Product } from '../../domain/catalog/types.ts';
import { ArchImage } from './ArchImage.tsx';
import { Badge } from './Badge.tsx';

interface ProductCardProps {
  readonly product: Product;
  /** `home` = best-seller card with tagline, `shop` = grid card with rating. */
  readonly variant: 'home' | 'shop';
}

/** Product tile linking to `/product/:id`. A best seller badge wins over NEW. */
export function ProductCard({ product, variant }: ProductCardProps) {
  const isHome = variant === 'home';
  const badge = product.isBestSeller === true ? 'best' : product.isNew === true ? 'new' : undefined;
  return (
    <Link to={`/product/${product.id}`} className="flex flex-col text-wine no-underline">
      <div className="relative">
        <ArchImage
          src={product.image}
          alt={`${product.brand} ${product.displayName}`}
          variant="card"
          fallbackLabel={product.brand}
        />
        {badge !== undefined && <Badge kind={badge} placement={isHome ? 'homeCard' : 'shopCard'} />}
      </div>
      <div className={isHome ? 'mt-[18px] text-[11px] font-bold tracking-[2.5px]' : 'mt-[16px] text-[11px] font-bold tracking-[2.5px]'}>
        {product.brand.toUpperCase()}
      </div>
      <div className={isHome ? 'mt-[6px] font-display text-[21px] leading-[1.2]' : 'mt-[6px] font-display text-[20px] leading-[1.2]'}>
        {product.displayName}
      </div>
      {isHome ? (
        <>
          {product.tagline !== undefined && (
            <div className="mt-[6px] text-[13px] leading-[1.5] text-muted">{product.tagline}</div>
          )}
          <div className="mt-[12px] text-[17px] font-bold">{formatPrice(product.price)}</div>
        </>
      ) : (
        <div className="mt-[10px] flex items-center justify-between">
          <span className="text-[16px] font-bold">{formatPrice(product.price)}</span>
          {product.rating !== undefined && (
            <span className="text-[12px] font-semibold">★ {product.rating.toFixed(1)}</span>
          )}
        </div>
      )}
    </Link>
  );
}
