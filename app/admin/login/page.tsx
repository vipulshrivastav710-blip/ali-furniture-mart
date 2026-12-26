import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminFromCookies } from "@/lib/auth";
import { getStoreSettings } from "@/lib/catalog";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const existing = await getAdminFromCookies();
  if (existing) {
    redirect("/admin");
  }
  const settings = await getStoreSettings();
  return <AdminLoginClient brandCredit={settings.brand_credit} />;
}
