import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminFromCookies } from "@/lib/auth";
import {
  getAdminStats,
  getCategories,
  getInquiries,
  getMediaAssets,
  getProducts,
  getStoreSettings,
} from "@/lib/catalog";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const user = await getAdminFromCookies();
  if (!user) {
    redirect("/admin/login");
  }

  const [stats, products, categories, inquiries, media, settings] =
    await Promise.all([
      getAdminStats(),
      getProducts({ includeUnpublished: true }),
      getCategories(true),
      getInquiries(),
      getMediaAssets(),
      getStoreSettings(),
    ]);

  return (
    <AdminDashboardClient
      user={user}
      initialStats={stats}
      initialProducts={products}
      initialCategories={categories}
      initialInquiries={inquiries}
      initialMedia={media}
      initialSettings={settings}
    />
  );
}
