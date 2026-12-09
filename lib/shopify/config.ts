import "server-only";

import { SHOPIFY_STOREFRONT_API_VERSION } from "@/lib/shopify/constants";
import { ShopifyConfigurationError } from "@/lib/shopify/errors";

const PLACEHOLDER_STORE_DOMAIN = "your-store.myshopify.com";

export const SHOPIFY_ENV = {
  storeDomain: "PUBLIC_STORE_DOMAIN",
  privateStorefrontToken: "PRIVATE_STOREFRONT_API_TOKEN",
} as const;

export type ShopifyServerConfig = {
  storeDomain: string;
  privateStorefrontToken: string;
  storefrontId?: string;
  apiVersion: typeof SHOPIFY_STOREFRONT_API_VERSION;
};

export type ShopifyConfigResult =
  | { ok: true; config: ShopifyServerConfig }
  | { ok: false; missing: readonly string[] };

export function readShopifyServerConfig(): ShopifyConfigResult {
  const missing: string[] = [];
  const storeDomain = readConfiguredValue(process.env.PUBLIC_STORE_DOMAIN);
  const privateStorefrontToken = readConfiguredValue(
    process.env.PRIVATE_STOREFRONT_API_TOKEN,
  );

  if (!storeDomain || storeDomain === PLACEHOLDER_STORE_DOMAIN) {
    missing.push(SHOPIFY_ENV.storeDomain);
  }

  if (!privateStorefrontToken) {
    missing.push(SHOPIFY_ENV.privateStorefrontToken);
  }

  if (!storeDomain || !privateStorefrontToken || missing.length > 0) {
    return { ok: false, missing };
  }

  const storefrontId = readConfiguredValue(process.env.PUBLIC_STOREFRONT_ID);

  return {
    ok: true,
    config: {
      storeDomain,
      privateStorefrontToken,
      apiVersion: SHOPIFY_STOREFRONT_API_VERSION,
      ...(storefrontId ? { storefrontId } : {}),
    },
  };
}

export function requireShopifyServerConfig(): ShopifyServerConfig {
  const result = readShopifyServerConfig();
  if (!result.ok) {
    throw new ShopifyConfigurationError(result.missing);
  }
  return result.config;
}

function readConfiguredValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
