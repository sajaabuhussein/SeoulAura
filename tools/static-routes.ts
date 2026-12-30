/**
 * Static route list shared by the post-build step (tools/postbuild-routes.mjs) and checked
 * against the router by tests/unit/staticRoutes.test.ts, so a new route cannot be forgotten.
 * Paths are relative to the site base; '' is the home page (dist/index.html itself).
 */
export const STATIC_ROUTES: readonly string[] = [
  '',
  'shop',
  'best-sellers',
  'new',
  'brands',
  'about',
  'quiz',
  'checkout',
  'shipping',
  'returns',
  'faqs',
  'contact',
];

/** Routes with one parameter segment, e.g. `product/:id` becomes `product/<id>` per product. */
export const PARAM_ROUTE_PREFIXES: readonly string[] = ['product'];

/** Product ids become folder names, so only this alphabet is ever written to disk. */
export const SAFE_ID = /^[a-z0-9][a-z0-9-]*$/;
