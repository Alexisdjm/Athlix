import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ShopifyDiagnostics } from "@/components/dev/shopify-diagnostics";
import { getStorefrontDiagnostics } from "@/lib/shopify/services/store-catalog";

export const metadata = {
  title: "Shopify connection",
  robots: { index: false, follow: false },
};

export default function ShopifyDevPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <Suspense fallback={<p className="px-6 py-16">Checking Shopify…</p>}>
      <ShopifyDiagnosticsLoader />
    </Suspense>
  );
}

async function ShopifyDiagnosticsLoader() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const diagnostics = await getStorefrontDiagnostics();
  return <ShopifyDiagnostics diagnostics={diagnostics} />;
}
