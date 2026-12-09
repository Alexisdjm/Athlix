import "server-only";

import {
  StorefrontApiError,
  StorefrontTimeoutError,
  type GraphQLFormattedError,
} from "@shopify/hydrogen";

export class ShopifyConfigurationError extends Error {
  readonly missing: readonly string[];

  constructor(missing: readonly string[]) {
    super(
      `Shopify configuration is incomplete. Missing: ${missing.join(", ")}.`,
    );
    this.name = "ShopifyConfigurationError";
    this.missing = missing;
  }
}

export class StorefrontQueryError extends Error {
  readonly graphqlMessages: readonly string[];

  constructor(errors: readonly GraphQLFormattedError[]) {
    const graphqlMessages = errors
      .map((error) => error.message.trim())
      .filter((message) => message.length > 0)
      .slice(0, 5);
    super(
      graphqlMessages.length > 0
        ? graphqlMessages.join(" ")
        : "The Storefront API returned a GraphQL error.",
    );
    this.name = "StorefrontQueryError";
    this.graphqlMessages = graphqlMessages;
  }
}

export type PublicStorefrontError = {
  message: string;
  httpStatus?: number;
  requestId?: string;
};

/**
 * Maps a Storefront failure to text that is safe to render.
 * Hydrogen's error message can include a slice of the response body, so it stays on the server.
 */
export function toPublicStorefrontError(error: unknown): PublicStorefrontError {
  if (error instanceof StorefrontTimeoutError) {
    return { message: "The Storefront API request timed out." };
  }

  if (error instanceof StorefrontQueryError) {
    return { message: error.message };
  }

  if (error instanceof ShopifyConfigurationError) {
    return {
      message: `Shopify configuration is incomplete. Missing: ${error.missing.join(", ")}.`,
    };
  }

  if (error instanceof StorefrontApiError) {
    return {
      message: storefrontHttpMessage(error.status),
      httpStatus: error.status,
      requestId: error.requestId,
    };
  }

  return {
    message: "The Storefront API request failed before a response was received.",
  };
}

function storefrontHttpMessage(status: number | undefined): string {
  if (status === 401 || status === 403) {
    return "Shopify rejected the private Storefront API token or the token is missing access.";
  }

  if (status === 404) {
    return "Shopify could not find a Storefront API endpoint for the configured store domain.";
  }

  if (status === 429) {
    return "Shopify rate-limited the Storefront API request. Try again later.";
  }

  if (status === undefined) {
    return "The Storefront API could not be reached.";
  }

  return `The Storefront API request failed with HTTP ${status}.`;
}
