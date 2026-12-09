import "server-only";

import {
  createShopifyRequestContext,
  createStorefrontClient,
  type PrivateNoBuyerContextStorefrontClient,
} from "@shopify/hydrogen";

import { requireShopifyServerConfig } from "@/lib/shopify/config";
import { i18n } from "@/lib/shopify/i18n";

let catalogClient: PrivateNoBuyerContextStorefrontClient | undefined;

/**
 * Shared catalog client. It uses the private Storefront token and does not
 * forward a buyer IP, so product and collection reads can be cached for every
 * visitor. Cart, customer, and session reads need a separate per-request
 * `private` client; that client must not use this singleton.
 */
export function getCatalogStorefrontClient(): PrivateNoBuyerContextStorefrontClient {
  if (catalogClient) {
    return catalogClient;
  }

  const config = requireShopifyServerConfig();
  const requestContext = createShopifyRequestContext({
    request: { headers: new Headers() },
    i18n,
    locale: i18n.defaultLocale,
  });

  catalogClient = createStorefrontClient({
    type: "private_no_buyer_context",
    requestContext,
    config: {
      storeDomain: config.storeDomain,
      privateStorefrontToken: config.privateStorefrontToken,
      apiVersion: config.apiVersion,
      ...(config.storefrontId ? { storefrontId: config.storefrontId } : {}),
    },
  });

  return catalogClient;
}
