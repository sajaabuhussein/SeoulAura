/**
 * Content-Security-Policy for the built pages (D16). `img-src` lists the exact hosts of the
 * product and review photos shipped in the catalog, so it follows the
 * data: a photo from a new host is allowed by the next build. Any other host (including one a photo
 * redirects to) is refused by the browser, which shows the label tile instead.
 */
import products from '../src/data/catalog/products.json' with { type: 'json' };
import reviews from '../src/data/catalog/reviews.json' with { type: 'json' };

interface WithImage {
  readonly image?: unknown;
}

/** Hosts of every https image URL in the shipped data, sorted. Anything that is not https is ignored. */
export function imageHosts(
  records: readonly (readonly WithImage[])[] = [products, reviews],
): string[] {
  const hosts = new Set<string>();
  for (const { image: value } of records.flat()) {
    if (typeof value !== 'string') continue;
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && url.username === '' && url.password === '')
        hosts.add(url.host);
    } catch {
      // Not a URL: the image component shows the label tile for it, so there is nothing to allow.
    }
  }
  return [...hosts].sort();
}

/** A bare host (optionally with a port): nothing that could add a scheme, path or a further source. */
const SAFE_HOST = /^[a-z0-9.-]+(:\d+)?$/;

/** The policy string placed in the `<meta>` tag. Throws for a host that is not a plain host[:port]. */
export function buildCsp(hosts: readonly string[] = imageHosts()): string {
  for (const host of hosts) {
    if (!SAFE_HOST.test(host))
      throw new Error(`csp: refusing unsafe image host ${JSON.stringify(host)}`);
  }
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `img-src ${["'self'", 'data:', ...hosts.map((host) => `https://${host}`)].join(' ')}`,
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
}
