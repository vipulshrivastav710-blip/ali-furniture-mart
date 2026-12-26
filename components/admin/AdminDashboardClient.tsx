"use client";

import React, { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  AdminStats,
  AdminUser,
  Category,
  Inquiry,
  InquiryStatus,
  MediaAsset,
  Product,
  ProductSpec,
  StockStatus,
  StoreSettings,
} from "@/lib/types";
import {
  INQUIRY_STATUS_LABELS,
  INQUIRY_TYPE_LABELS,
  STOCK_STATUS_LABELS,
  buildWhatsAppUrl,
  formatBytes,
  formatPrice,
  safeImageUrl,
} from "@/lib/slug";
import { BrandLogo } from "@/components/brand/Logo";
import { ImagePickerModal } from "./ImagePickerModal";

type AdminTab = "overview" | "products" | "categories" | "media" | "inquiries" | "settings";

interface AdminDashboardClientProps {
  user: AdminUser;
  initialStats: AdminStats;
  initialProducts: Product[];
  initialCategories: Category[];
  initialInquiries: Inquiry[];
  initialMedia: MediaAsset[];
  initialSettings: StoreSettings;
}

interface ProductFormState {
  id?: number;
  name: string;
  slug: string;
  sku: string;
  category_id: string;
  price: string;
  compare_at_price: string;
  short_description: string;
  description: string;
  dimensions: string;
  material: string;
  finish: string;
  lead_time: string;
  stock_status: StockStatus;
  badge: string;
  is_featured: boolean;
  is_published: boolean;
  images: string[];
  specs: ProductSpec[];
  sort_order: string;
}

interface CategoryFormState {
  id?: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: string;
  is_featured: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: "",
  slug: "",
  sku: "",
  category_id: "",
  price: "",
  compare_at_price: "",
  short_description: "",
  description: "",
  dimensions: "",
  material: "",
  finish: "",
  lead_time: "4–6 weeks",
  stock_status: "made_to_order",
  badge: "",
  is_featured: false,
  is_published: true,
  images: [],
  specs: [],
  sort_order: "10",
};

const EMPTY_CATEGORY_FORM: CategoryFormState = {
  name: "",
  slug: "",
  description: "",
  image_url: "",
  sort_order: "1",
  is_featured: true,
};

function statusBadgeClass(status: InquiryStatus): string {
  switch (status) {
    case "new":
      return "bg-[#FBF2E1] text-[#8A5A19] border-[#D6B67D]/50";
    case "contacted":
      return "bg-[#EFEAE2] text-[#513324] border-[#3D2519]/20";
    case "quoted":
      return "bg-[#EBF1EC] text-[#3F5A47] border-[#3F5A47]/25";
    case "closed":
      return "bg-[#F3ECE1] text-[#8A634D] border-[#3D2519]/15";
  }
}

export function AdminDashboardClient({
  user,
  initialStats,
  initialProducts,
  initialCategories,
  initialInquiries,
  initialMedia,
  initialSettings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState<AdminStats>(initialStats);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [inquiries, setInquiries] = useState<Inquiry[]>(initialInquiries);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(initialMedia);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);

  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);
  const [busy, setBusy] = useState(false);

  // Filters
  const [productSearch, setProductSearch] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("all");
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<"all" | InquiryStatus>("all");

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [imagePickerTarget, setImagePickerTarget] = useState<"product" | "category" | null>(null);

  // Category modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(EMPTY_CATEGORY_FORM);

  // Inquiry active notes state
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [inquiryNoteDraft, setInquiryNoteDraft] = useState("");
  const [inquiryStatusDraft, setInquiryStatusDraft] = useState<InquiryStatus>("new");

  // Media upload
  const [mediaAltDraft, setMediaAltDraft] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  // Settings form
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(initialSettings);

  const notify = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    setToast({ msg, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3000);
  }, []);

  const refreshStats = useCallback(async () => {
    const res = await fetch("/api/admin/stats");
    if (res.status === 401) {
      router.replace("/admin/login");
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as { stats: AdminStats };
      setStats(data.stats);
    }
  }, [router]);

  const refreshCategories = useCallback(async () => {
    const res = await fetch("/api/admin/categories");
    if (res.ok) {
      const data = (await res.json()) as { categories: Category[] };
      setCategories(data.categories);
    }
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  // --- Product Handlers ---
  const openCreateProduct = () => {
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      category_id: categories[0] ? String(categories[0].id) : "",
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setProductForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      category_id: p.category_id ? String(p.category_id) : "",
      price: String(p.price),
      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : "",
      short_description: p.short_description,
      description: p.description,
      dimensions: p.dimensions,
      material: p.material,
      finish: p.finish,
      lead_time: p.lead_time,
      stock_status: p.stock_status,
      badge: p.badge,
      is_featured: Boolean(p.is_featured),
      is_published: Boolean(p.is_published),
      images: p.images,
      specs: p.specs,
      sort_order: String(p.sort_order),
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        name: productForm.name,
        slug: productForm.slug || undefined,
        sku: productForm.sku,
        category_id: productForm.category_id ? Number(productForm.category_id) : null,
        price: Number(productForm.price) || 0,
        compare_at_price: productForm.compare_at_price
          ? Number(productForm.compare_at_price)
          : null,
        currency: settings.currency_code || "INR",
        short_description: productForm.short_description,
        description: productForm.description,
        dimensions: productForm.dimensions,
        material: productForm.material,
        finish: productForm.finish,
        lead_time: productForm.lead_time,
        stock_status: productForm.stock_status,
        badge: productForm.badge,
        is_featured: productForm.is_featured,
        is_published: productForm.is_published,
        images: productForm.images,
        specs: productForm.specs.filter((s) => s.label.trim() && s.value.trim()),
        sort_order: Number(productForm.sort_order) || 0,
      };

      const url = productForm.id
        ? `/api/admin/products/${productForm.id}`
        : "/api/admin/products";
      const method = productForm.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { product?: Product; error?: string };
      if (!res.ok || !data.product) {
        notify(data.error ?? "Failed to save piece", "err");
        return;
      }

      const saved = data.product;
      setProducts((prev) =>
        productForm.id
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev],
      );
      setProductModalOpen(false);
      notify(productForm.id ? "Piece updated" : "Piece added to catalog");
      await Promise.all([refreshStats(), refreshCategories()]);
    } catch {
      notify("Network error saving piece", "err");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
      if (!res.ok) {
        notify("Could not delete piece", "err");
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      notify(`Deleted "${p.name}"`);
      await Promise.all([refreshStats(), refreshCategories()]);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickToggleProduct = async (
    p: Product,
    field: "is_published" | "is_featured",
  ) => {
    const nextVal = !(p[field] === 1);
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: nextVal }),
    });
    if (res.ok) {
      const data = (await res.json()) as { product: Product };
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? data.product : item)),
      );
      await refreshStats();
    } else {
      notify("Failed to update visibility", "err");
    }
  };

  // --- Category Handlers ---
  const openCreateCategory = () => {
    setCategoryForm({
      ...EMPTY_CATEGORY_FORM,
      sort_order: String(categories.length + 1),
    });
    setCategoryModalOpen(true);
  };

  const openEditCategory = (c: Category) => {
    setCategoryForm({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image_url: c.image_url,
      sort_order: String(c.sort_order),
      is_featured: Boolean(c.is_featured),
    });
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const url = categoryForm.id
        ? `/api/admin/categories/${categoryForm.id}`
        : "/api/admin/categories";
      const method = categoryForm.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: categoryForm.name,
          slug: categoryForm.slug || undefined,
          description: categoryForm.description,
          image_url: categoryForm.image_url,
          sort_order: Number(categoryForm.sort_order) || 0,
          is_featured: categoryForm.is_featured,
        }),
      });
      const data = (await res.json()) as { category?: Category; error?: string };
      if (!res.ok || !data.category) {
        notify(data.error ?? "Failed to save category", "err");
        return;
      }
      setCategoryModalOpen(false);
      notify(categoryForm.id ? "Category updated" : "Category created");
      await Promise.all([refreshCategories(), refreshStats()]);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (c: Category) => {
    if (
      !window.confirm(
        `Delete "${c.name}"? Products in this category will remain published without a category.`,
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/categories/${c.id}`, { method: "DELETE" });
    if (res.ok) {
      notify(`Deleted "${c.name}"`);
      await Promise.all([refreshCategories(), refreshStats()]);
    } else {
      notify("Failed to delete category", "err");
    }
  };

  // --- Media Handlers ---
  const uploadMediaFile = async (file: File | null) => {
    if (!file) return;
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("alt_text", mediaAltDraft.trim() || file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as { asset?: MediaAsset; error?: string };
      if (!res.ok || !data.asset) {
        notify(data.error ?? "Upload failed", "err");
        return;
      }
      setMediaAssets((prev) => [data.asset!, ...prev]);
      setMediaAltDraft("");
      notify("Uploaded image to Cloudflare R2");
      await refreshStats();
    } catch {
      notify("Network error uploading file", "err");
    } finally {
      setUploadingMedia(false);
      if (mediaInputRef.current) mediaInputRef.current.value = "";
    }
  };

  const handleDeleteMedia = async (asset: MediaAsset) => {
    if (!window.confirm(`Delete "${asset.filename}" from R2 storage?`)) return;
    const res = await fetch(`/api/admin/media/${asset.id}`, { method: "DELETE" });
    if (res.ok) {
      setMediaAssets((prev) => prev.filter((a) => a.id !== asset.id));
      notify("Removed from R2");
      await refreshStats();
    } else {
      notify("Failed to remove asset", "err");
    }
  };

  // --- Inquiry Handlers ---
  const openInquiry = (inq: Inquiry) => {
    setSelectedInquiry(inq);
    setInquiryStatusDraft(inq.status);
    setInquiryNoteDraft(inq.admin_notes);
  };

  const handleUpdateInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiry) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/inquiries/${selectedInquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: inquiryStatusDraft,
          admin_notes: inquiryNoteDraft,
        }),
      });
      const data = (await res.json()) as { inquiry?: Inquiry; error?: string };
      if (!res.ok || !data.inquiry) {
        notify(data.error ?? "Failed to update inquiry", "err");
        return;
      }
      setInquiries((prev) =>
        prev.map((item) => (item.id === data.inquiry!.id ? data.inquiry! : item)),
      );
      setSelectedInquiry(data.inquiry);
      notify("Inquiry updated");
      await refreshStats();
    } finally {
      setBusy(false);
    }
  };

  // --- Settings Handler ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: settingsDraft }),
      });
      const data = (await res.json()) as { settings?: StoreSettings; error?: string };
      if (!res.ok || !data.settings) {
        notify(data.error ?? "Failed to save settings", "err");
        return;
      }
      setSettings(data.settings);
      setSettingsDraft(data.settings);
      notify("Storefront settings saved to D1");
    } finally {
      setBusy(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat =
      productCatFilter === "all" || String(p.category_id ?? "") === productCatFilter;
    const q = productSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.category_name ?? "").toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const filteredInquiries = inquiries.filter(
    (inq) => inquiryStatusFilter === "all" || inq.status === inquiryStatusFilter,
  );

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package, badge: stats.totalProducts },
    { id: "categories", label: "Categories", icon: FolderOpen },
    { id: "media", label: "R2 Media", icon: ImageIcon, badge: stats.totalMedia },
    {
      id: "inquiries",
      label: "Inquiries",
      icon: Inbox,
      badge: stats.newInquiries > 0 ? stats.newInquiries : undefined,
    },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-[#FAF6F0] text-[#2D1B12]">
      {/* Desktop Walnut Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#24160F] text-[#FAF6F0] lg:flex">
        <div>
          <div className="border-b border-[#E5CEA0]/15 px-6 py-6">
            <Link href="/">
              <BrandLogo variant="light" compact creditText={settings.brand_credit} />
            </Link>
          </div>
          <nav className="space-y-1 px-3 py-5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-xs font-medium tracking-[0.06em] transition ${
                    active
                      ? "bg-[#3D2519] text-[#FAF6F0] shadow-inner ring-1 ring-[#E5CEA0]/30"
                      : "text-[#C8B09C] hover:bg-[#3D2519]/50 hover:text-[#FAF6F0]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 ${active ? "text-[#E5CEA0]" : "text-[#AA8871]"}`}
                    />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                        item.id === "inquiries" && stats.newInquiries > 0
                          ? "bg-[#C19A5B] text-[#20130C]"
                          : "bg-[#20130C] text-[#E5CEA0]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#E5CEA0]/15 p-4">
          <div className="mb-3 rounded-xl bg-[#2D1B12] px-3.5 py-3">
            <p className="truncate text-xs font-semibold text-[#FAF6F0]">{user.name}</p>
            <p className="truncate text-[10px] text-[#C8B09C]">{user.email}</p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/"
              target="_blank"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E5CEA0]/25 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E5CEA0] transition hover:bg-[#3D2519]"
            >
              View Site
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="flex items-center justify-center rounded-lg border border-[#E5CEA0]/20 px-3 py-2 text-[#C8B09C] transition hover:bg-[#3D2519] hover:text-[#FAF6F0]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-50 flex bg-[#20130C]/65 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-64 flex-col justify-between bg-[#24160F] text-[#FAF6F0]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#E5CEA0]/15 px-5 py-5">
                  <BrandLogo variant="light" compact creditText={settings.brand_credit} />
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="text-[#C8B09C]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="space-y-1 p-3">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-xs font-medium ${
                          active
                            ? "bg-[#3D2519] text-[#FAF6F0]"
                            : "text-[#C8B09C]"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-4 w-4 text-[#E5CEA0]" />
                          {item.label}
                        </span>
                        {item.badge !== undefined && (
                          <span className="rounded-full bg-[#C19A5B] px-2 py-0.5 text-[10px] font-bold text-[#20130C]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
              <div className="border-t border-[#E5CEA0]/15 p-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5CEA0]/25 py-2.5 text-xs uppercase tracking-[0.16em] text-[#E5CEA0]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#3D2519]/10 bg-[#FAF6F0]/92 px-5 py-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3D2519]/15 bg-[#FDFBF8] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#A67F43]">
                Atelier Admin
              </p>
              <h1 className="font-serif text-2xl font-medium capitalize text-[#2D1B12] sm:text-3xl">
                {activeTab === "media" ? "R2 Media Library" : activeTab}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === "products" && (
              <button
                type="button"
                onClick={openCreateProduct}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3D2519] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF6F0] transition hover:bg-[#2D1B12]"
              >
                <Plus className="h-3.5 w-3.5 text-[#E5CEA0]" />
                Add Piece
              </button>
            )}
            {activeTab === "categories" && (
              <button
                type="button"
                onClick={openCreateCategory}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3D2519] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF6F0] transition hover:bg-[#2D1B12]"
              >
                <Plus className="h-3.5 w-3.5 text-[#E5CEA0]" />
                Add Category
              </button>
            )}
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-full border border-[#3D2519]/18 bg-[#FDFBF8] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3D2519] transition hover:border-[#C19A5B] sm:inline-flex"
            >
              Live Store
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8">
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Published Pieces",
                    value: `${stats.publishedProducts} / ${stats.totalProducts}`,
                    sub: `${stats.featuredProducts} featured on homepage`,
                  },
                  {
                    label: "Collections",
                    value: String(stats.totalCategories),
                    sub: "Curated room categories",
                  },
                  {
                    label: "Open Inquiries",
                    value: String(stats.newInquiries),
                    sub: `${stats.totalInquiries} total client requests`,
                    highlight: stats.newInquiries > 0,
                  },
                  {
                    label: "R2 Media Assets",
                    value: String(stats.totalMedia),
                    sub: "Cloudflare R2 uploads",
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className={`rounded-2xl border p-6 ${
                      card.highlight
                        ? "border-[#C19A5B]/55 bg-[#FDFBF8] shadow-[0_12px_32px_-20px_rgba(193,154,91,0.45)]"
                        : "border-[#3D2519]/10 bg-[#FDFBF8]"
                    }`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#A67F43]">
                      {card.label}
                    </p>
                    <p className="mt-2 font-serif text-4xl font-medium tabular-nums text-[#2D1B12]">
                      {card.value}
                    </p>
                    <p className="mt-1 text-xs text-[#8A634D]">{card.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8] p-6 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-medium text-[#2D1B12]">
                      Recent Client Inquiries
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("inquiries")}
                      className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A67F43] hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-[#3D2519]/8">
                    {stats.recentInquiries.length === 0 ? (
                      <p className="py-10 text-center text-sm text-[#8A634D]">
                        No inquiries yet. Requests submitted on the storefront appear here immediately.
                      </p>
                    ) : (
                      stats.recentInquiries.map((inq) => (
                        <button
                          key={inq.id}
                          type="button"
                          onClick={() => {
                            openInquiry(inq);
                            setActiveTab("inquiries");
                          }}
                          className="flex w-full items-center justify-between gap-4 py-3.5 text-left transition hover:bg-[#FAF6F0]/70"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#2D1B12]">
                              {inq.customer_name}
                            </p>
                            <p className="truncate text-xs text-[#8A634D]">
                              {INQUIRY_TYPE_LABELS[inq.inquiry_type]} · {inq.phone}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${statusBadgeClass(
                              inq.status,
                            )}`}
                          >
                            {INQUIRY_STATUS_LABELS[inq.status]}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-6 lg:col-span-5">
                  <div className="rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8] p-6">
                    <h2 className="font-serif text-2xl font-medium text-[#2D1B12]">
                      Inventory Breakdown
                    </h2>
                    <div className="mt-4 space-y-3">
                      {(
                        ["in_stock", "made_to_order", "limited", "out_of_stock"] as StockStatus[]
                      ).map((key) => {
                        const count = stats.stockBreakdown[key] ?? 0;
                        const pct =
                          stats.totalProducts > 0
                            ? Math.round((count / stats.totalProducts) * 100)
                            : 0;
                        return (
                          <div key={key}>
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-[#513324]">
                                {STOCK_STATUS_LABELS[key]}
                              </span>
                              <span className="tabular-nums text-[#8A634D]">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F3ECE1]">
                              <div
                                className="h-full rounded-full bg-[#C19A5B]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E5CEA0]/30 bg-[#2D1B12] p-6 text-[#FAF6F0]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E5CEA0]">
                      Quick Actions
                    </p>
                    <div className="mt-4 grid grid-cols-1 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("products");
                          openCreateProduct();
                        }}
                        className="flex items-center justify-between rounded-xl bg-[#3D2519] px-4 py-3 text-xs font-medium hover:bg-[#513324]"
                      >
                        <span>Add New Furniture Piece</span>
                        <Plus className="h-4 w-4 text-[#E5CEA0]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("media")}
                        className="flex items-center justify-between rounded-xl bg-[#3D2519] px-4 py-3 text-xs font-medium hover:bg-[#513324]"
                      >
                        <span>Upload Showroom Photo (R2)</span>
                        <Upload className="h-4 w-4 text-[#E5CEA0]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("settings")}
                        className="flex items-center justify-between rounded-xl bg-[#3D2519] px-4 py-3 text-xs font-medium hover:bg-[#513324]"
                      >
                        <span>Edit Brand & Contact Details</span>
                        <Settings className="h-4 w-4 text-[#E5CEA0]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {activeTab === "products" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A634D]" />
                  <input
                    className="afm-input pl-10"
                    placeholder="Search by piece name, SKU, or category..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                </div>
                <select
                  aria-label="Filter by category"
                  className="afm-input w-auto min-w-[180px]"
                  value={productCatFilter}
                  onChange={(e) => setProductCatFilter(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#3D2519]/10 bg-[#F3ECE1]/65 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6D4734]">
                      <tr>
                        <th className="px-5 py-3.5">Piece</th>
                        <th className="px-4 py-3.5">Category</th>
                        <th className="px-4 py-3.5">Price</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5 text-center">Featured</th>
                        <th className="px-4 py-3.5 text-center">Published</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3D2519]/8">
                      {filteredProducts.map((p) => (
                        <tr key={p.id} className="transition hover:bg-[#FAF6F0]/75">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={safeImageUrl(p.images[0])}
                                alt={p.name}
                                className="h-12 w-16 shrink-0 rounded-lg object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-serif text-lg font-medium text-[#2D1B12]">
                                  {p.name}
                                </p>
                                <p className="text-[11px] text-[#8A634D]">{p.sku || p.slug}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#513324]">
                            {p.category_name || "—"}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold tabular-nums text-[#2D1B12]">
                            {formatPrice(p.price, settings.currency_symbol, settings.currency_code)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="rounded-full border border-[#3D2519]/15 bg-[#F3ECE1] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#513324]">
                              {STOCK_STATUS_LABELS[p.stock_status]}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleQuickToggleProduct(p, "is_featured")}
                              aria-label="Toggle featured"
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
                                p.is_featured
                                  ? "bg-[#FBF2E1] text-[#C19A5B]"
                                  : "text-[#C8B09C] hover:bg-[#F3ECE1]"
                              }`}
                            >
                              <Star className={`h-4 w-4 ${p.is_featured ? "fill-current" : ""}`} />
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleQuickToggleProduct(p, "is_published")}
                              className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition ${
                                p.is_published
                                  ? "bg-[#EBF1EC] text-[#3F5A47]"
                                  : "bg-[#FAEAE9] text-[#8A3430]"
                              }`}
                            >
                              {p.is_published ? "Live" : "Draft"}
                            </button>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                aria-label={`Edit ${p.name}`}
                                className="rounded-lg border border-[#3D2519]/15 p-2 text-[#513324] hover:border-[#C19A5B] hover:bg-white"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p)}
                                aria-label={`Delete ${p.name}`}
                                className="rounded-lg border border-[#8A3430]/20 p-2 text-[#8A3430] hover:bg-[#FAEAE9]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {activeTab === "categories" && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="overflow-hidden rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8]"
                >
                  <div className="relative aspect-[16/10] bg-[#F3ECE1]">
                    <img
                      src={safeImageUrl(cat.image_url)}
                      alt={cat.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-[#2D1B12]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E5CEA0]">
                      Order #{cat.sort_order}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-2xl font-medium text-[#2D1B12]">
                          {cat.name}
                        </h3>
                        <p className="text-[11px] text-[#A67F43]">
                          /{cat.slug} · {cat.product_count ?? 0} pieces
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-[#6D4734]">
                      {cat.description || "No description"}
                    </p>
                    <div className="mt-4 flex gap-2 border-t border-[#3D2519]/10 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditCategory(cat)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#3D2519]/18 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3D2519] hover:border-[#C19A5B]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="rounded-lg border border-[#8A3430]/20 px-3 py-2 text-[#8A3430] hover:bg-[#FAEAE9]"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* R2 MEDIA LIBRARY */}
          {activeTab === "media" && (
            <div className="space-y-6">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0] ?? null;
                  void uploadMediaFile(file);
                }}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                  dragging
                    ? "border-[#C19A5B] bg-[#F3ECE1]"
                    : "border-[#3D2519]/20 bg-[#FDFBF8]"
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F3ECE1] text-[#A67F43]">
                  {uploadingMedia ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                </div>
                <p className="mt-3 font-serif text-2xl font-medium text-[#2D1B12]">
                  Upload Imagery to Cloudflare R2
                </p>
                <p className="mt-1 text-xs text-[#6D4734]">
                  JPEG, PNG, WebP, or AVIF up to 10 MB. Stored securely and served from /api/media/...
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  <input
                    className="afm-input w-56"
                    placeholder="Optional alt text..."
                    value={mediaAltDraft}
                    onChange={(e) => setMediaAltDraft(e.target.value)}
                  />
                  <input
                    ref={mediaInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(e) => void uploadMediaFile(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    disabled={uploadingMedia}
                    onClick={() => mediaInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#3D2519] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FAF6F0] transition hover:bg-[#2D1B12] disabled:opacity-60"
                  >
                    Choose Image
                  </button>
                </div>
              </div>

              {mediaAssets.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#8A634D]">
                  No images uploaded to R2 yet. Built-in editorial photography remains active in the Atelier Library.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {mediaAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="overflow-hidden rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8]"
                    >
                      <div className="aspect-square bg-[#F3ECE1]">
                        <img
                          src={safeImageUrl(asset.url)}
                          alt={asset.alt_text || asset.filename}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-3.5">
                        <p className="truncate text-xs font-semibold text-[#2D1B12]">
                          {asset.filename}
                        </p>
                        <p className="text-[10px] text-[#8A634D]">
                          {formatBytes(asset.size_bytes)} · {asset.content_type.replace("image/", "").toUpperCase()}
                        </p>
                        <div className="mt-3 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(asset.url);
                              notify("URL copied to clipboard");
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#3D2519]/15 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#3D2519] hover:border-[#C19A5B]"
                          >
                            <Copy className="h-3 w-3" />
                            Copy URL
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteMedia(asset)}
                            aria-label="Delete image"
                            className="rounded-lg border border-[#8A3430]/20 px-2.5 py-1.5 text-[#8A3430] hover:bg-[#FAEAE9]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* INQUIRIES CRM */}
          {activeTab === "inquiries" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="flex flex-wrap gap-2">
                  {(["all", "new", "contacted", "quoted", "closed"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setInquiryStatusFilter(st)}
                      className={`rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                        inquiryStatusFilter === st
                          ? "bg-[#3D2519] text-[#FAF6F0]"
                          : "border border-[#3D2519]/15 bg-[#FDFBF8] text-[#6D4734]"
                      }`}
                    >
                      {st === "all" ? "All" : INQUIRY_STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredInquiries.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#3D2519]/20 bg-[#FDFBF8] py-14 text-center text-sm text-[#8A634D]">
                      No inquiries in this view.
                    </div>
                  ) : (
                    filteredInquiries.map((inq) => (
                      <button
                        key={inq.id}
                        type="button"
                        onClick={() => openInquiry(inq)}
                        className={`block w-full rounded-2xl border p-5 text-left transition ${
                          selectedInquiry?.id === inq.id
                            ? "border-[#C19A5B] bg-white shadow-sm"
                            : "border-[#3D2519]/10 bg-[#FDFBF8] hover:border-[#C19A5B]/50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-serif text-xl font-medium text-[#2D1B12]">
                              {inq.customer_name}
                            </p>
                            <p className="text-xs text-[#8A634D]">
                              {INQUIRY_TYPE_LABELS[inq.inquiry_type]} · {inq.phone}
                              {inq.city ? ` · ${inq.city}` : ""}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${statusBadgeClass(
                              inq.status,
                            )}`}
                          >
                            {INQUIRY_STATUS_LABELS[inq.status]}
                          </span>
                        </div>
                        {inq.message && (
                          <p className="mt-2 line-clamp-2 text-xs text-[#513324]">
                            {inq.message}
                          </p>
                        )}
                        {inq.items.length > 0 && (
                          <p className="mt-2 text-[11px] font-medium text-[#A67F43]">
                            {inq.items.length} shortlisted piece(s)
                          </p>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-5">
                {selectedInquiry ? (
                  <form
                    onSubmit={handleUpdateInquiry}
                    className="sticky top-24 space-y-4 rounded-2xl border border-[#3D2519]/12 bg-[#FDFBF8] p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A67F43]">
                          Inquiry #{selectedInquiry.id}
                        </p>
                        <h3 className="font-serif text-2xl font-medium text-[#2D1B12]">
                          {selectedInquiry.customer_name}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusBadgeClass(
                          selectedInquiry.status,
                        )}`}
                      >
                        {INQUIRY_STATUS_LABELS[selectedInquiry.status]}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-[#513324]">
                      <p>
                        <strong>Phone:</strong>{" "}
                        <a href={`tel:${selectedInquiry.phone}`} className="underline">
                          {selectedInquiry.phone}
                        </a>
                      </p>
                      {selectedInquiry.email && (
                        <p>
                          <strong>Email:</strong> {selectedInquiry.email}
                        </p>
                      )}
                      {selectedInquiry.city && (
                        <p>
                          <strong>City:</strong> {selectedInquiry.city}
                        </p>
                      )}
                      {buildWhatsAppUrl(
                        selectedInquiry.phone,
                        `Hello ${selectedInquiry.customer_name}, thank you for contacting ${settings.brand_name}.`,
                      ) && (
                        <a
                          href={
                            buildWhatsAppUrl(
                              selectedInquiry.phone,
                              `Hello ${selectedInquiry.customer_name}, thank you for contacting ${settings.brand_name}.`,
                            )!
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A67F43] underline"
                        >
                          Reply on WhatsApp →
                        </a>
                      )}
                    </div>

                    {selectedInquiry.message && (
                      <div className="rounded-xl bg-[#F3ECE1] p-3.5 text-xs leading-relaxed text-[#3D2519]">
                        {selectedInquiry.message}
                      </div>
                    )}

                    {selectedInquiry.items.length > 0 && (
                      <div className="space-y-2 border-t border-[#3D2519]/10 pt-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A634D]">
                          Shortlisted Pieces
                        </p>
                        {selectedInquiry.items.map((item) => (
                          <div
                            key={item.productId}
                            className="flex justify-between text-xs text-[#2D1B12]"
                          >
                            <span>
                              {item.quantity}× {item.name}
                            </span>
                            <span className="tabular-nums">
                              {formatPrice(
                                item.price * item.quantity,
                                settings.currency_symbol,
                                settings.currency_code,
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="border-t border-[#3D2519]/10 pt-3">
                      <label className="afm-label" htmlFor="inq-status">
                        Status
                      </label>
                      <select
                        id="inq-status"
                        className="afm-input"
                        value={inquiryStatusDraft}
                        onChange={(e) =>
                          setInquiryStatusDraft(e.target.value as InquiryStatus)
                        }
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="quoted">Quoted</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>

                    <div>
                      <label className="afm-label" htmlFor="inq-notes">
                        Internal Atelier Notes
                      </label>
                      <textarea
                        id="inq-notes"
                        rows={4}
                        className="afm-input resize-none"
                        value={inquiryNoteDraft}
                        onChange={(e) => setInquiryNoteDraft(e.target.value)}
                        placeholder="Quoted price, fabric swatch sent, follow-up date..."
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3D2519] py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#FAF6F0] transition hover:bg-[#2D1B12] disabled:opacity-60"
                    >
                      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                      Save Update
                    </button>
                  </form>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#3D2519]/20 bg-[#FDFBF8] p-12 text-center text-sm text-[#8A634D]">
                    Select an inquiry to inspect shortlisted pieces and record atelier follow-up notes.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === "settings" && (
            <form
              onSubmit={handleSaveSettings}
              className="mx-auto max-w-4xl space-y-8 rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8] p-6 sm:p-8"
            >
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#2D1B12]">
                  Brand Identity & Hero Copy
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="afm-label">Brand Name</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.brand_name}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, brand_name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Brand Credit</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.brand_credit}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, brand_credit: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Tagline</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.brand_tagline}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, brand_tagline: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Top Announcement Bar</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.announcement_text}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          announcement_text: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Hero Headline</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.hero_headline}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, hero_headline: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Hero Subheadline</label>
                    <textarea
                      rows={2}
                      className="afm-input resize-none"
                      value={settingsDraft.hero_subheadline}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          hero_subheadline: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#3D2519]/10 pt-6">
                <h2 className="font-serif text-2xl font-medium text-[#2D1B12]">
                  Showroom, Contact & Currency
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="afm-label">Showroom Address</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.showroom_address}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          showroom_address: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">City / Region</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.showroom_city}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, showroom_city: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Opening Hours</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.showroom_hours}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, showroom_hours: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Phone Number</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.contact_phone}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, contact_phone: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">WhatsApp Number (digits w/ country code)</label>
                    <input
                      className="afm-input"
                      placeholder="919876543210"
                      value={settingsDraft.contact_whatsapp}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          contact_whatsapp: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Contact Email</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.contact_email}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, contact_email: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Instagram URL</label>
                    <input
                      className="afm-input"
                      placeholder="https://instagram.com/..."
                      value={settingsDraft.instagram_url}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, instagram_url: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Currency Symbol</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.currency_symbol}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          currency_symbol: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Currency Code</label>
                    <input
                      className="afm-input"
                      value={settingsDraft.currency_code}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, currency_code: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-[#3D2519]/10 pt-5">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-full bg-[#3D2519] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FAF6F0] transition hover:bg-[#2D1B12] disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save All Settings
                </button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* Product Create/Edit Modal */}
      <AnimatePresence>
        {productModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProductModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#20130C]/60 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveProduct}
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#3D2519]/15 bg-[#FAF6F0] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#3D2519]/10 px-6 py-4">
                <h2 className="font-serif text-2xl font-medium text-[#2D1B12]">
                  {productForm.id ? "Edit Furniture Piece" : "Add Furniture Piece"}
                </h2>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-full p-1.5 hover:bg-[#F3ECE1]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="afm-label">Piece Name *</label>
                    <input
                      required
                      className="afm-input"
                      value={productForm.name}
                      onChange={(e) =>
                        setProductForm({ ...productForm, name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Category</label>
                    <select
                      className="afm-input"
                      value={productForm.category_id}
                      onChange={(e) =>
                        setProductForm({ ...productForm, category_id: e.target.value })
                      }
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="afm-label">SKU</label>
                    <input
                      className="afm-input"
                      placeholder="AFM-LR-105"
                      value={productForm.sku}
                      onChange={(e) =>
                        setProductForm({ ...productForm, sku: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Price ({settings.currency_symbol}) *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      className="afm-input"
                      value={productForm.price}
                      onChange={(e) =>
                        setProductForm({ ...productForm, price: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Compare-at Price</label>
                    <input
                      type="number"
                      min="0"
                      className="afm-input"
                      value={productForm.compare_at_price}
                      onChange={(e) =>
                        setProductForm({ ...productForm, compare_at_price: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Stock Status</label>
                    <select
                      className="afm-input"
                      value={productForm.stock_status}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          stock_status: e.target.value as StockStatus,
                        })
                      }
                    >
                      <option value="in_stock">Ready to Ship</option>
                      <option value="made_to_order">Made to Order</option>
                      <option value="limited">Limited Edition</option>
                      <option value="out_of_stock">Sold Out</option>
                    </select>
                  </div>
                  <div>
                    <label className="afm-label">Badge Label</label>
                    <input
                      className="afm-input"
                      placeholder="Signature / New Arrival"
                      value={productForm.badge}
                      onChange={(e) =>
                        setProductForm({ ...productForm, badge: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Dimensions</label>
                    <input
                      className="afm-input"
                      placeholder="240 W × 98 D × 76 H cm"
                      value={productForm.dimensions}
                      onChange={(e) =>
                        setProductForm({ ...productForm, dimensions: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="afm-label">Lead Time</label>
                    <input
                      className="afm-input"
                      value={productForm.lead_time}
                      onChange={(e) =>
                        setProductForm({ ...productForm, lead_time: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Materials</label>
                    <input
                      className="afm-input"
                      value={productForm.material}
                      onChange={(e) =>
                        setProductForm({ ...productForm, material: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Finish</label>
                    <input
                      className="afm-input"
                      value={productForm.finish}
                      onChange={(e) =>
                        setProductForm({ ...productForm, finish: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Short Summary</label>
                    <input
                      className="afm-input"
                      value={productForm.short_description}
                      onChange={(e) =>
                        setProductForm({ ...productForm, short_description: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="afm-label">Full Description</label>
                    <textarea
                      rows={3}
                      className="afm-input resize-none"
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({ ...productForm, description: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Product Images */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="afm-label mb-0">Gallery Images</label>
                    <button
                      type="button"
                      onClick={() => setImagePickerTarget("product")}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F3ECE1] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#3D2519] hover:bg-[#E8DCCB]"
                    >
                      <Plus className="h-3 w-3" />
                      Add / Upload Image
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2.5">
                    {productForm.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative h-20 w-24 overflow-hidden rounded-xl border border-[#3D2519]/15"
                      >
                        <img
                          src={safeImageUrl(url)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              images: productForm.images.filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#20130C]/80 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2D1B12]">
                    <input
                      type="checkbox"
                      checked={productForm.is_featured}
                      onChange={(e) =>
                        setProductForm({ ...productForm, is_featured: e.target.checked })
                      }
                      className="accent-[#C19A5B]"
                    />
                    Featured Piece
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2D1B12]">
                    <input
                      type="checkbox"
                      checked={productForm.is_published}
                      onChange={(e) =>
                        setProductForm({ ...productForm, is_published: e.target.checked })
                      }
                      className="accent-[#C19A5B]"
                    />
                    Published on Storefront
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#3D2519]/10 bg-[#FDFBF8] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-full border border-[#3D2519]/20 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#513324]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-full bg-[#3D2519] px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF6F0] hover:bg-[#2D1B12] disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {productForm.id ? "Save Changes" : "Create Piece"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Create/Edit Modal */}
      <AnimatePresence>
        {categoryModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCategoryModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#20130C]/60 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveCategory}
              className="w-full max-w-lg space-y-4 rounded-2xl border border-[#3D2519]/15 bg-[#FAF6F0] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-medium text-[#2D1B12]">
                  {categoryForm.id ? "Edit Category" : "New Category"}
                </h2>
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="rounded-full p-1.5 hover:bg-[#F3ECE1]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div>
                <label className="afm-label">Category Name *</label>
                <input
                  required
                  className="afm-input"
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="afm-label">Description</label>
                <textarea
                  rows={2}
                  className="afm-input resize-none"
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, description: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="afm-label">Cover Image URL</label>
                <div className="flex gap-2">
                  <input
                    className="afm-input flex-1"
                    value={categoryForm.image_url}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, image_url: e.target.value })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setImagePickerTarget("category")}
                    className="shrink-0 rounded-xl border border-[#3D2519]/20 bg-[#F3ECE1] px-4 text-[10px] font-semibold uppercase tracking-[0.14em]"
                  >
                    Browse
                  </button>
                </div>
              </div>
              <div>
                <label className="afm-label">Sort Order</label>
                <input
                  type="number"
                  min="0"
                  className="afm-input w-28"
                  value={categoryForm.sort_order}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, sort_order: e.target.value })
                  }
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="rounded-full border border-[#3D2519]/20 px-5 py-2 text-xs font-semibold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#3D2519] px-6 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF6F0]"
                >
                  Save
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reusable Image Picker Modal */}
      <ImagePickerModal
        open={imagePickerTarget !== null}
        mediaAssets={mediaAssets}
        onClose={() => setImagePickerTarget(null)}
        onUploaded={(asset) => {
          setMediaAssets((prev) => [asset, ...prev]);
          void refreshStats();
        }}
        onSelect={(url) => {
          if (imagePickerTarget === "product") {
            setProductForm((prev) => ({ ...prev, images: [...prev.images, url] }));
          } else if (imagePickerTarget === "category") {
            setCategoryForm((prev) => ({ ...prev, image_url: url }));
          }
        }}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className={`fixed bottom-6 right-6 z-[80] flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium shadow-xl ${
              toast.kind === "err"
                ? "bg-[#8A3430] text-white"
                : "border border-[#E5CEA0]/40 bg-[#2D1B12] text-[#FAF6F0]"
            }`}
          >
            <Check className="h-3.5 w-3.5 text-[#E5CEA0]" />
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
