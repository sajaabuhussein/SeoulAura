import { createCatalogRepository } from './data/catalog/catalogRepository.ts';
import { CLAIMS, type Claims } from './data/catalog/claims.ts';
import { FEATURED_BRAND_IDS } from './data/catalog/curation.ts';
import { HERO_IMAGE_FILE } from './data/catalog/media.ts';
import { buildPageContent } from './data/catalog/pageContent.ts';
import { createSafeStorage, type SafeStorage } from './data/storage/safeStorage.ts';
import { createCartRepository } from './data/storage/cartRepository.ts';
import { createQuizRepository } from './data/storage/quizRepository.ts';
import { MAX_WISHLIST } from './data/storage/validate.ts';
import { createWishlistRepository } from './data/storage/wishlistRepository.ts';
import { PAGE_SIZE, type Brand, type Product } from './domain/catalog/types.ts';
import type { QuizContent } from './domain/quiz/content.ts';
import type { CatalogRepository } from './domain/repositories.ts';
import { err, ok, type Result } from './domain/result.ts';
import { logError } from './data/log.ts';
import { createPersistentStore } from './presentation/stores/persistentStore.ts';
import type { AppServices, QuizRuntime, QuizUnavailable } from './presentation/services.tsx';

/** Reasons the app cannot start; shown as a plain error page, never as a stack trace. */
export interface StartupError {
  readonly code: 'catalog_unavailable';
}

export interface ComposeOptions {
  readonly catalog: CatalogRepository;
  readonly storage: SafeStorage;
  readonly heroImageUrl: string;
  readonly shopPageSize: number;
  readonly featuredBrandIds: readonly string[];
  readonly wishlistHeart: boolean;
  /** Which unconfirmed claims the informational pages may state; defaults to the production config. */
  readonly claims?: Claims;
}

/**
 * Loads the quiz engine and its text on first use, so visitors who never open the quiz do not
 * download them. The engine annotates the catalog once here; a failed load is not remembered, so
 * the next attempt (for example after the connection returns) can succeed.
 */
function createQuizRuntimeLoader(
  products: readonly Product[],
  content: QuizContent,
): () => Promise<Result<QuizRuntime, QuizUnavailable>> {
  let pending: Promise<Result<QuizRuntime, QuizUnavailable>> | undefined;
  const load = async (): Promise<Result<QuizRuntime, QuizUnavailable>> => {
    try {
      const [{ createQuizEngine }, { loadQuizCopy }] = await Promise.all([
        import('./domain/quiz/engine.ts'),
        import('./data/catalog/quizCopy.ts'),
      ]);
      const copy = loadQuizCopy();
      if (!copy.ok) {
        logError('quiz_copy_invalid', { reason: copy.error });
        return err({ code: 'quiz_unavailable' });
      }
      return ok({ engine: createQuizEngine(products), copy: copy.value, content });
    } catch {
      logError('quiz_load_failed');
      return err({ code: 'quiz_unavailable' });
    }
  };
  return () => {
    pending ??= load().then((result) => {
      if (!result.ok) {
        pending = undefined;
      }
      return result;
    });
    return pending;
  };
}

/**
 * Wires repositories into the services the UI uses. The catalog is read once; cart and
 * wishlist storage need the known product ids, so it must load first.
 */
export async function composeServices(options: ComposeOptions): Promise<AppServices | StartupError> {
  const [products, brands, reviews, quizContent] = await Promise.all([
    options.catalog.list(),
    options.catalog.brands(),
    options.catalog.reviews(),
    options.catalog.quizContent(),
  ]);
  const pages = buildPageContent(options.claims ?? CLAIMS);
  if (!products.ok || !brands.ok || !reviews.ok || !quizContent.ok || !pages.ok) {
    return { code: 'catalog_unavailable' };
  }
  const knownIds = new Set(products.value.map((product) => product.id));
  const brandById = new Map(brands.value.map((brand) => [brand.id, brand] as const));
  const quizRepository = createQuizRepository(options.storage, quizContent.value.questions);
  // Loading rewrites answers saved by the old site, so the pregnancy answer leaves the device on the
  // first visit even if the quiz is never opened.
  quizRepository.load();
  const featuredBrands = options.featuredBrandIds
    .map((id) => brandById.get(id))
    .filter((brand): brand is Brand => brand !== undefined);
  return {
    catalog: { products: products.value, brands: brands.value, reviews: reviews.value, featuredBrands },
    cart: createPersistentStore(createCartRepository(options.storage, knownIds)),
    wishlist: createPersistentStore(createWishlistRepository(options.storage, knownIds)),
    wishlistLimit: MAX_WISHLIST,
    pages: pages.value,
    claims: options.claims ?? CLAIMS,
    quiz: {
      repository: quizRepository,
      loadRuntime: createQuizRuntimeLoader(products.value, quizContent.value),
    },
    heroImageUrl: options.heroImageUrl,
    shopPageSize: options.shopPageSize,
    features: { wishlistHeart: options.wishlistHeart },
  };
}

/** Production wiring: bundled catalog, browser storage, the self-hosted hero photo. */
export function composeProduction(): Promise<AppServices | StartupError> {
  return composeServices({
    catalog: createCatalogRepository(),
    storage: createSafeStorage(),
    heroImageUrl: `${import.meta.env.BASE_URL}${HERO_IMAGE_FILE}`,
    shopPageSize: PAGE_SIZE,
    featuredBrandIds: FEATURED_BRAND_IDS,
    wishlistHeart: true,
  });
}

export function isStartupError(value: AppServices | StartupError): value is StartupError {
  return 'code' in value;
}
