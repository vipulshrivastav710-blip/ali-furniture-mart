import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts, getStoreSettings } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/public/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug, false);
  if (!product) {
    return { title: "Piece Not Found" };
  }
  return {
    title: product.name,
    description: product.short_description || product.description.slice(0, 155),
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allProducts, settings] = await Promise.all([
    getProductBySlug(slug, false),
    getProducts({ includeUnpublished: false }),
    getStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const related = allProducts
    .filter((item) => item.id !== product.id)
    .sort((a, b) => {
      const aSame = a.category_id === product.category_id ? 1 : 0;
      const bSame = b.category_id === product.category_id ? 1 : 0;
      return bSame - aSame;
    })
    .slice(0, 3);

  return (
    <ProductDetailClient
      product={product}
      related={related}
      settings={settings}
    />
  );
}
