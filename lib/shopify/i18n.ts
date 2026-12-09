import { defineShopifyI18n } from "@shopify/hydrogen";

/**
 * Single-market definition for this phase.
 * Shopify Markets will add `routing` later; do not read the buyer locale here.
 */
export const i18n = defineShopifyI18n({
  defaultLocale: { language: "EN", country: "US" },
});
