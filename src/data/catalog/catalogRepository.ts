import { normalizeDisplayName, formatReviewAuthor } from '../../domain/catalog/names.ts';
import type { Brand, Product, Review } from '../../domain/catalog/types.ts';
import type { QuizContent } from '../../domain/quiz/content.ts';
import type { CatalogError, CatalogRepository } from '../../domain/repositories.ts';
import { err, ok, type Result } from '../../domain/result.ts';
import brandsJson from './brands.json' with { type: 'json' };
import { CLAIMS, type Claims } from './claims.ts';
import { BEST_SELLER_ORDER, DISPLAY_NAME_OVERRIDES, TAGLINES } from './curation.ts';
import productsJson from './products.json' with { type: 'json' };
import quizJson from './quiz-content.json' with { type: 'json' };
import reviewsJson from './reviews.json' with { type: 'json' };
import {
  validateAll,
  validateQuizContent,
  validateRawBrand,
  validateRawProduct,
  validateRawReview,
  type RawProduct,
} from './validators.ts';

/** Untyped catalog inputs; the bundled JSON by default, replaceable in tests and fixtures. */
export interface CatalogSource {
  readonly products: unknown;
  readonly brands: unknown;
  readonly reviews: unknown;
  readonly quiz: unknown;
}

export const BUNDLED_SOURCE: CatalogSource = {
  products: productsJson,
  brands: brandsJson,
  reviews: reviewsJson,
  quiz: quizJson,
};

interface BuiltCatalog {
  readonly products: readonly Product[];
  readonly brands: readonly Brand[];
  readonly reviews: readonly Review[];
  readonly quiz: QuizContent;
}

const invalid = (reason: string): Result<never, CatalogError> => err({ code: 'invalid_data', reason });

function toProduct(raw: RawProduct, brandId: string, claims: Claims): Product {
  const rank = BEST_SELLER_ORDER.indexOf(raw.id);
  return {
    id: raw.id,
    name: raw.name,
    displayName: DISPLAY_NAME_OVERRIDES[raw.id] ?? normalizeDisplayName(raw.name, raw.brand),
    brand: raw.brand,
    brandId,
    price: raw.price,
    image: raw.image,
    category: raw.category,
    skinType: raw.skinType,
    // Ratings have no confirmed source; hiding them here removes them from UI and sorting.
    rating: claims.productRatings ? raw.rating : undefined,
    description: raw.description,
    ingredients: raw.ingredients,
    isBestSeller: raw.isBestSeller,
    bestSellerRank: raw.isBestSeller === true && rank >= 0 ? rank + 1 : undefined,
    isNew: raw.isNew,
    tagline: TAGLINES[raw.id],
  };
}

/** Validates and curates the raw data. Any invalid record fails the whole catalog. */
export function buildCatalog(source: CatalogSource, claims: Claims = CLAIMS): Result<BuiltCatalog, CatalogError> {
  const products = validateAll(source.products, validateRawProduct, 'products');
  const brands = validateAll(source.brands, validateRawBrand, 'brands');
  const reviews = validateAll(source.reviews, validateRawReview, 'reviews');
  const quiz = validateQuizContent(source.quiz);
  if (!products.ok) return invalid(products.error);
  if (!brands.ok) return invalid(brands.error);
  if (!reviews.ok) return invalid(reviews.error);
  if (!quiz.ok) return invalid(quiz.error);
  const ids = new Set(products.value.map((product) => product.id));
  if (ids.size !== products.value.length) {
    return invalid('duplicate product ids');
  }
  const brandIdByName = new Map(brands.value.map((brand) => [brand.name, brand.id] as const));
  const built: Product[] = [];
  for (const raw of products.value) {
    const brandId = brandIdByName.get(raw.brand);
    if (brandId === undefined) {
      return invalid(`product ${raw.id}: unknown brand`);
    }
    built.push(toProduct(raw, brandId, claims));
  }
  return ok({
    products: built,
    brands: brands.value,
    reviews: claims.customerReviews
      ? reviews.value.map((review) => ({
          id: review.id,
          author: formatReviewAuthor(review.user),
          rating: review.rating,
          comment: review.comment,
        }))
      : [],
    quiz: quiz.value,
  });
}

/**
 * Catalog backed by bundled JSON. Built once; every method resolves from that snapshot.
 * `claims` decides which unconfirmed content is exposed (see `claims.ts`).
 */
export function createCatalogRepository(
  source: CatalogSource = BUNDLED_SOURCE,
  claims: Claims = CLAIMS,
): CatalogRepository {
  const built = buildCatalog(source, claims);
  const read = <T>(pick: (catalog: BuiltCatalog) => T): Promise<Result<T, CatalogError>> =>
    Promise.resolve(built.ok ? ok(pick(built.value)) : built);
  return {
    list: () => read((catalog) => catalog.products),
    byId: (id) => {
      if (!built.ok) {
        return Promise.resolve(built);
      }
      const product = built.value.products.find((candidate) => candidate.id === id);
      return Promise.resolve(product === undefined ? err({ code: 'not_found', id }) : ok(product));
    },
    brands: () => read((catalog) => catalog.brands),
    reviews: () => read((catalog) => catalog.reviews),
    quizContent: () => read((catalog) => catalog.quiz),
  };
}
