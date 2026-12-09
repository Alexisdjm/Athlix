export const STORE_CATALOG_LIMIT = 5;

export type StoreProductImage = {
  url: string;
  altText: string | null;
  width: number | null;
  height: number | null;
};

export type StoreProductCard = {
  id: string;
  handle: string;
  title: string;
  availableForSale: boolean;
  image: StoreProductImage | null;
  minPrice: {
    amount: string;
    currencyCode: string;
  };
};

export type StoreCatalogData = {
  shopName: string;
  products: StoreProductCard[];
};

export type StorefrontDiagnostics =
  | {
      status: "unconfigured";
      missing: readonly string[];
    }
  | {
      status: "empty";
      shopName: string;
    }
  | {
      status: "ok";
      shopName: string;
      products: readonly StoreProductCard[];
    }
  | {
      status: "error";
      message: string;
      httpStatus?: number;
      requestId?: string;
    };
