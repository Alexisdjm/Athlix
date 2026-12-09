import Image from "next/image";

import { SHOPIFY_STOREFRONT_API_VERSION } from "@/lib/shopify/constants";
import { STORE_CATALOG_LIMIT } from "@/lib/shopify/types/store-catalog";
import type {
  StorefrontDiagnostics,
  StoreProductCard,
} from "@/lib/shopify/types/store-catalog";

const SHOPIFY_IMAGE_HOST = "https://cdn.shopify.com/";

type ShopifyDiagnosticsProps = {
  diagnostics: StorefrontDiagnostics;
};

export function ShopifyDiagnostics({ diagnostics }: ShopifyDiagnosticsProps) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
          Development only
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Shopify connection
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Storefront API {SHOPIFY_STOREFRONT_API_VERSION}. This check requests{" "}
          {STORE_CATALOG_LIMIT} products and does not display secrets.
        </p>
      </header>

      <Status diagnostics={diagnostics} />
      {diagnostics.status === "ok" ? (
        <ProductList products={diagnostics.products} />
      ) : null}
    </main>
  );
}

function Status({ diagnostics }: ShopifyDiagnosticsProps) {
  if (diagnostics.status === "unconfigured") {
    return (
      <section className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <h2 className="text-lg font-semibold">Configuration pending</h2>
        <p role="status">
          Add the missing variables to <code>.env.local</code>, then restart{" "}
          <code>npm run dev</code>. Values are not shown here.
        </p>
        <ul className="list-disc pl-5">
          {diagnostics.missing.map((name) => (
            <li key={name}>
              <code>{name}</code>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (diagnostics.status === "error") {
    return (
      <section className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <h2 className="text-lg font-semibold">Connection failed</h2>
        <p role="status">{diagnostics.message}</p>
        {diagnostics.httpStatus ? (
          <p>HTTP status: {diagnostics.httpStatus}</p>
        ) : null}
        {diagnostics.requestId ? (
          <p>
            Shopify request ID: <code>{diagnostics.requestId}</code>
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="text-lg font-semibold">Connected</h2>
      <p role="status">
        Store name: {diagnostics.shopName || "The store returned an empty name."}
      </p>
      {diagnostics.status === "empty" ? (
        <p>
          The Headless channel returned no published products. Publish products
          to the Athlix Headless channel and refresh this page.
        </p>
      ) : null}
    </section>
  );
}

function ProductList({ products }: { products: readonly StoreProductCard[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Products</h2>
      <ul className="flex flex-col gap-4">
        {products.map((product) => (
          <li key={product.id}>
            <article className="flex gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
              <ProductImage product={product} />
              <div className="flex flex-col gap-1">
                <h3 className="font-medium">{product.title}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {product.handle}
                </p>
                <p>{formatMoney(product.minPrice.amount, product.minPrice.currencyCode)}</p>
                <p>{product.availableForSale ? "Available" : "Sold out"}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductImage({ product }: { product: StoreProductCard }) {
  const image = product.image;
  if (!image || !image.url.startsWith(SHOPIFY_IMAGE_HOST)) {
    return (
      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded bg-zinc-100 text-center text-xs text-zinc-500 dark:bg-zinc-900">
        No image
      </div>
    );
  }

  const alt = image.altText?.trim() || product.title;
  const width = image.width && image.width > 0 ? image.width : 800;
  const height = image.height && image.height > 0 ? image.height : 800;

  return (
    <Image
      src={image.url}
      alt={alt}
      width={width}
      height={height}
      sizes="96px"
      className="h-24 w-24 shrink-0 rounded object-cover"
    />
  );
}

function formatMoney(amount: string, currencyCode: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) {
    return `${amount} ${currencyCode}`;
  }

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currencyCode,
    }).format(value);
  } catch {
    return `${amount} ${currencyCode}`;
  }
}
