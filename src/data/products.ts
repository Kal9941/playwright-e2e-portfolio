/**
 * SauceDemo product catalog, used as the expected-value oracle for
 * catalog, sorting and checkout total assertions.
 * The key is the slug SauceDemo uses in its `data-test` attributes
 * (e.g. `add-to-cart-sauce-labs-backpack`). `id` is SauceDemo's own product id (`?id=` of the
 * detail page, `cart-contents` storage); the problem/error users break add/remove by its parity
 * (source `saucelabs/sample-app-web`, measured 2026-12-11).
 */
export const PRODUCTS = {
  'sauce-labs-backpack': { id: 4, name: 'Sauce Labs Backpack', price: 29.99 },
  'sauce-labs-bike-light': { id: 0, name: 'Sauce Labs Bike Light', price: 9.99 },
  'sauce-labs-bolt-t-shirt': { id: 1, name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  'sauce-labs-fleece-jacket': { id: 5, name: 'Sauce Labs Fleece Jacket', price: 49.99 },
  'sauce-labs-onesie': { id: 2, name: 'Sauce Labs Onesie', price: 7.99 },
  'test.allthethings()-t-shirt-(red)': { id: 3, name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 },
} as const;

export type ProductSlug = keyof typeof PRODUCTS;

/**
 * Resolves the short name a Gherkin step uses ("backpack", "bike light") to its slug,
 * by the end of the catalog name. Fails on zero or several matches, so a typo in a
 * .feature never silently picks another product.
 */
export function productSlugByAlias(alias: string): ProductSlug {
  const wanted = alias.trim().toLowerCase();
  const matches = (Object.keys(PRODUCTS) as ProductSlug[]).filter((slug) =>
    PRODUCTS[slug].name.toLowerCase().endsWith(wanted),
  );
  if (matches.length !== 1) {
    throw new Error(`Product alias "${alias}" matched ${matches.length} products: ${matches.join(', ') || 'none'}`);
  }
  return matches[0]!;
}

/** Products whose SauceDemo id is odd / even: the problem/error users fail to add odd, to remove even. */
export const slugsByIdParity = (parity: 'odd' | 'even'): ProductSlug[] =>
  (Object.keys(PRODUCTS) as ProductSlug[]).filter((slug) => (PRODUCTS[slug].id % 2 === 1) === (parity === 'odd'));

/** SauceDemo applies a flat 8% tax on the item total. */
export const TAX_RATE = 0.08;
