import "server-only";

import { gql, type StorefrontApi } from "@shopify/hydrogen";

import { PRODUCT_CARD_FRAGMENT } from "@/lib/shopify/fragments/product-card";

export const STORE_CATALOG_QUERY = gql(
  `query StoreCatalog($first: Int!, $country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
      shop {
        name
      }
      products(first: $first) {
        nodes {
          ...ProductCard
        }
      }
    }`,
  [PRODUCT_CARD_FRAGMENT],
);

export type StoreCatalogQueryResult = StorefrontApi.ResultOf<
  typeof STORE_CATALOG_QUERY
>;
export type StoreCatalogQueryVariables = StorefrontApi.VariablesOf<
  typeof STORE_CATALOG_QUERY
>;
