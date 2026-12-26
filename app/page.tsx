import React from "react";
import { getCategories, getProducts, getStoreSettings } from "@/lib/catalog";
import { StorefrontClient } from "@/components/public/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, products, settings] = await Promise.all([
    getCategories(true),
    getProducts({ includeUnpublished: false }),
    getStoreSettings(),
  ]);

  return (
    <StorefrontClient
      initialCategories={categories}
      initialProducts={products}
      settings={settings}
    />
  );
}
