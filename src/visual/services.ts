/**
 * Fixtures for the visual comparison against the approved design (`npm run test:visual`).
 * Loaded only by `main.tsx` in the `visual` build mode and never part of a production bundle.
 *
 * The design mock-ups show a hand-picked catalog (photos, ratings, a Shop filter whose results
 * ignore real categories), so each page gets its own small catalog built from real records:
 *  - home:    the 9 design products with their real data, reviews and ratings switched ON;
 *  - shop:    the 6 products of the Shop mock-up forced into "Toners & essences" + "Sensitive"
 *             (design conflict C4), in design order, plus filler so there are 3 pages of 6;
 *  - product: the 9 products minus the snail essence (the pairing rule would pick it for step 2
 *             where the mock-up shows the Anua toner) and the hand-cleaned "Relief Sun SPF50+" title.
 * Photos are the design's own files, served by the test runner under `visual-assets/`.
 */
import { BUNDLED_SOURCE, createCatalogRepository } from '../data/catalog/catalogRepository.ts';
import { CLAIMS } from '../data/catalog/claims.ts';
import { FEATURED_BRAND_IDS } from '../data/catalog/curation.ts';
import { createSafeStorage } from '../data/storage/safeStorage.ts';
import { composeServices, type StartupError } from '../compose.ts';
import type { Product } from '../domain/catalog/types.ts';
import { PAGE_SIZE } from '../domain/catalog/types.ts';
import type { CatalogRepository } from '../domain/repositories.ts';
import { ok } from '../domain/result.ts';
import type { AppServices } from '../presentation/services.tsx';

type Page = 'home' | 'shop' | 'product';

/** Design photo per product id (files in `seoulaura-design-ref/imgdl`). */
const PHOTO: Readonly<Record<string, string>> = {
  'dr-althea-relief': 'althea.jpg',
  'eqqualberry-nad-serum': 'eqq.jpg',
  'celimax-retinal': 'celimax.jpg',
  'acne-patch': 'patch.jpg',
  'anua-toner': 'anuatoner.jpg',
  'boj-relief-sun': 'boj.jpg',
  'snail-essence': 'snail.jpg',
  'laneige-lip-mask': 'laneige.jpg',
  'anua-oil': 'anuaoil.jpg',
};

/** Products of the Shop mock-up, in the order the design shows them. */
const SHOP_ORDER: readonly string[] = [
  'anua-toner',
  'boj-relief-sun',
  'snail-essence',
  'dr-althea-relief',
  'laneige-lip-mask',
  'anua-oil',
];
const SHOP_PAGE_SIZE = 6;
const FILLER_COUNT = 9;

const assetUrl = (file: string): string => `${import.meta.env.BASE_URL}visual-assets/${file}`;

function pageFor(pathname: string): Page {
  const path = pathname.replace(import.meta.env.BASE_URL.replace(/\/$/, ''), '');
  if (path.startsWith('/shop')) return 'shop';
  if (path.startsWith('/product/')) return 'product';
  return 'home';
}

function shopCatalog(products: readonly Product[]): Product[] {
  const base = SHOP_ORDER.map((id, index) => {
    const product = products.find((candidate) => candidate.id === id);
    if (product === undefined) {
      throw new Error(`visual fixture: missing product ${id}`);
    }
    return {
      ...product,
      category: 'Toners & Essences' as const,
      skinType: [...new Set([...product.skinType, 'Sensitive' as const])],
      bestSellerRank: index + 1,
    };
  });
  const filler = Array.from({ length: FILLER_COUNT }, (_, index) => {
    const source = base[index % base.length];
    if (source === undefined) {
      throw new Error('visual fixture: empty shop order');
    }
    return { ...source, id: `filler-${String(index + 1)}`, bestSellerRank: 100 + index, isBestSeller: false, isNew: false };
  });
  return [...base, ...filler];
}

function productCatalog(products: readonly Product[]): Product[] {
  return products
    .filter((product) => product.id !== 'snail-essence')
    .map((product) => (product.id === 'boj-relief-sun' ? { ...product, displayName: 'Relief Sun SPF50+' } : product));
}

/** The bundled catalog restricted to the design products, with design photos and per-page tweaks. */
function visualCatalog(page: Page): CatalogRepository {
  const designProducts = (BUNDLED_SOURCE.products as readonly { id: string }[]).filter((raw) => raw.id in PHOTO);
  const repository = createCatalogRepository(
    { ...BUNDLED_SOURCE, products: designProducts },
    { ...CLAIMS, customerReviews: true, productRatings: true },
  );
  const list: CatalogRepository['list'] = async () => {
    const result = await repository.list();
    if (!result.ok) {
      return result;
    }
    const withPhotos = result.value.map((product) => ({ ...product, image: assetUrl(PHOTO[product.id] ?? '') }));
    if (page === 'shop') return ok(shopCatalog(withPhotos));
    if (page === 'product') return ok(productCatalog(withPhotos));
    return ok(withPhotos);
  };
  return { ...repository, list };
}

/** In-memory `Storage` so the fixture never reads or writes the browser's real localStorage. */
function memoryStorage(initial: Readonly<Record<string, string>>): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => {
      data.clear();
    },
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

/** Services for the visual build: design catalog for the page at `pathname`, 2 items in the cart. */
export function composeVisual(pathname: string): Promise<AppServices | StartupError> {
  const page = pageFor(pathname);
  const cart = JSON.stringify({
    v: 2,
    items: [
      { id: 'dr-althea-relief', qty: 1 },
      { id: 'anua-toner', qty: 1 },
    ],
  });
  return composeServices({
    catalog: visualCatalog(page),
    storage: createSafeStorage({ backend: memoryStorage({ seoul_aura_cart_v2: cart }), events: null }),
    heroImageUrl: assetUrl('hero.jpg'),
    shopPageSize: page === 'shop' ? SHOP_PAGE_SIZE : PAGE_SIZE,
    featuredBrandIds: FEATURED_BRAND_IDS,
    // The heart is an addition to the approved Product design (answer Q4); hiding it keeps the comparison exact.
    wishlistHeart: false,
  });
}
