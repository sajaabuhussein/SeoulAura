import { createContext, useContext, type ReactNode } from 'react';

import type { Claims } from '../data/catalog/claims.ts';
import type { PageContent } from '../data/catalog/pageContent.ts';
import type { QuizCopy } from '../data/catalog/quizCopy.ts';
import type { CartLine } from '../domain/cart/cart.ts';
import type { Brand, Product, Review } from '../domain/catalog/types.ts';
import type { QuizContent } from '../domain/quiz/content.ts';
import type { QuizEngine } from '../domain/quiz/engine.ts';
import type { QuizRepository } from '../domain/repositories.ts';
import type { Result } from '../domain/result.ts';
import type { PersistentStore } from './stores/persistentStore.ts';

/** The catalog as loaded once at startup (see `src/compose.ts`). */
export interface CatalogSnapshot {
  readonly products: readonly Product[];
  readonly brands: readonly Brand[];
  /** Empty while the reviews claim is unconfirmed. */
  readonly reviews: readonly Review[];
  /** "Trending brands" pills on Home, in design order (unknown ids already dropped). */
  readonly featuredBrands: readonly Brand[];
}

/** Everything the quiz screens need; loaded on demand because it is the largest part of the app. */
export interface QuizRuntime {
  readonly engine: QuizEngine<Product>;
  readonly copy: QuizCopy;
  readonly content: QuizContent;
}

/** The quiz engine or its text could not be loaded (network error, corrupt data). */
export interface QuizUnavailable { readonly code: 'quiz_unavailable' }

export interface QuizServices {
  readonly repository: QuizRepository;
  /** Resolves once per page load; a failure is retried on the next call. */
  loadRuntime(): Promise<Result<QuizRuntime, QuizUnavailable>>;
}

/** Everything the UI needs from the outside world; built by the composition root. */
export interface AppServices {
  readonly catalog: CatalogSnapshot;
  readonly cart: PersistentStore<readonly CartLine[]>;
  readonly wishlist: PersistentStore<readonly string[]>;
  /** Most wishlist entries the storage keeps. */
  readonly wishlistLimit: number;
  /** Informational page text, already filtered through the claims config. */
  readonly pages: PageContent;
  /** Which unconfirmed claims the UI may state (the quiz results timelines). */
  readonly claims: Claims;
  readonly quiz: QuizServices;
  readonly heroImageUrl: string;
  /** Products per Shop page. */
  readonly shopPageSize: number;
  /** Optional UI parts that are not part of the approved design. */
  readonly features: { readonly wishlistHeart: boolean };
}

const ServicesContext = createContext<AppServices | undefined>(undefined);

export function ServicesProvider({ services, children }: { readonly services: AppServices; readonly children: ReactNode }) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

/** Throws only on a programming error (a component rendered outside the provider). */
export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (services === undefined) {
    throw new Error('useServices must be used inside <ServicesProvider>');
  }
  return services;
}
