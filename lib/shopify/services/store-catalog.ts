import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { shopifyCacheProfiles, shopifyCacheTags } from "@/lib/shopify/cache";
import { getCatalogStorefrontClient } from "@/lib/shopify/client";
import { readShopifyServerConfig } from "@/lib/shopify/config";
import { StorefrontQueryError, toPublicStorefrontError } from "@/lib/shopify/errors";
import {
  STORE_CATALOG_QUERY,
  type StoreCatalogQueryResult,
} from "@/lib/shopify/queries/store-catalog";
import {
  STORE_CATALOG_LIMIT,
  type StoreCatalogData,
  type StorefrontDiagnostics,
  type StoreProductCard,
} from "@/lib/shopify/types/store-catalog";

type CatalogProduct = StoreCatalogQueryResult["products"]["nodes"][number];

/**
 * Live Storefront read used by the development diagnostic.
 * Failures are not cached. The page must not treat a missing token as success.
 */
export async function getStorefrontDiagnostics(): Promise<StorefrontDiagnostics> {
  const config = readShopifyServerConfig();
  if (!config.ok) {
    return { status: "unconfigured", missing: config.missing };
  }

  try {
    const catalog = await queryStoreCatalog();
    if (catalog.products.length === 0) {
      return { status: "empty", shopName: catalog.shopName };
    }
    return { status: "ok", ...catalog };
  } catch (error) {
    return { status: "error", ...toPublicStorefrontError(error) };
  }
}

/**
 * Shared catalog read for later storefront pages.
 * Next.js Cache Components is the only cache. Hydrogen's Oxygen sub-request
 * cache is not configured because this app does not run on Oxygen.
 */
export async function getStoreCatalog(): Promise<StoreCatalogData> {
  "use cache";
  cacheLife(shopifyCacheProfiles.catalog);
  cacheTag(shopifyCacheTags.catalog, shopifyCacheTags.products);

  return queryStoreCatalog();
}

async function queryStoreCatalog(): Promise<StoreCatalogData> {
  const storefront = getCatalogStorefrontClient();
  const result = await storefront.graphql(STORE_CATALOG_QUERY, {
    variables: { first: STORE_CATALOG_LIMIT },
  });

  if (result.errors?.length) {
    throw new StorefrontQueryError(result.errors);
  }

  if (!result.data) {
    throw new StorefrontQueryError([]);
  }

  return {
    shopName: result.data.shop.name,
    products: result.data.products.nodes.map(toProductCard),
  };
}

function toProductCard(product: CatalogProduct): StoreProductCard {
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    availableForSale: product.availableForSale,
    image: product.featuredImage
      ? {
          url: product.featuredImage.url,
          altText: product.featuredImage.altText ?? null,
          width: product.featuredImage.width ?? null,
          height: product.featuredImage.height ?? null,
        }
      : null,
    minPrice: {
      amount: product.priceRange.minVariantPrice.amount,
      currencyCode: product.priceRange.minVariantPrice.currencyCode,
    },
  };
}
