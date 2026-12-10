/**
 * SauceDemo product catalog, used as the expected-value oracle for
 * catalog, sorting and checkout total assertions.
 * The key is the slug SauceDemo uses in its `data-test` attributes
 * (e.g. `add-to-cart-sauce-labs-backpack`).
 */
export const PRODUCTS = {
  'sauce-labs-backpack': { name: 'Sauce Labs Backpack', price: 29.99 },
  'sauce-labs-bike-light': { name: 'Sauce Labs Bike Light', price: 9.99 },
  'sauce-labs-bolt-t-shirt': { name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  'sauce-labs-fleece-jacket': { name: 'Sauce Labs Fleece Jacket', price: 49.99 },
  'sauce-labs-onesie': { name: 'Sauce Labs Onesie', price: 7.99 },
  'test.allthethings()-t-shirt-(red)': { name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 },
} as const;

export type ProductSlug = keyof typeof PRODUCTS;

/** SauceDemo applies a flat 8% tax on the item total. */
export const TAX_RATE = 0.08;
