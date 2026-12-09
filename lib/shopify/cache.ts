/**
 * Cache tags for catalog data stored by Next.js Cache Components.
 * A later Shopify webhook can call `revalidateTag` with one of these tags.
 * Do not attach them to cart, session, or customer data.
 */
export const shopifyCacheTags = {
  catalog: "shopify:catalog",
  products: "shopify:products",
  collections: "shopify:collections",
  content: "shopify:content",
} as const;

/**
 * Built-in Next.js `cacheLife` profiles chosen for shared Storefront data.
 * `hours` covers product identity, price, and availability in one entry.
 * Editorial content can use `days` when metaobjects are added.
 */
export const shopifyCacheProfiles = {
  catalog: "hours",
  content: "days",
} as const;
