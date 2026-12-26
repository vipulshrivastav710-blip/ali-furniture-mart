"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Hammer,
  Loader2,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import type { Category, InquiryItem, Product, StoreSettings } from "@/lib/types";
import {
  STOCK_STATUS_LABELS,
  buildWhatsAppUrl,
  formatPrice,
  safeExternalUrl,
  safeImageUrl,
} from "@/lib/slug";
import { BrandLogo } from "@/components/brand/Logo";
import { ATELIER_EASE, AtelierReveal, GoldRuleDraw } from "./MotionPrimitives";
import { ProductModal } from "./ProductModal";
import { InquiryDrawer } from "./InquiryDrawer";

interface StorefrontClientProps {
  initialCategories: Category[];
  initialProducts: Product[];
  settings: StoreSettings;
}

const STORAGE_KEY = "afm_inquiry_shortlist_v1";

const PILLARS = [
  {
    icon: Hammer,
    title: "Heirloom Joinery",
    body: "Hand-cut mortise, tenon, and dovetail construction engineered in kiln-seasoned solid walnut.",
  },
  {
    icon: Compass,
    title: "Bespoke Sizing",
    body: "Every sofa, table, and bed tailored to your exact architectural proportions, stone, and upholstery.",
  },
  {
    icon: Truck,
    title: "White-Glove Delivery",
    body: "Insured room-of-choice placement, precision leveling, and complete packaging removal by our team.",
  },
  {
    icon: ShieldCheck,
    title: "10-Year Assurance",
    body: "Backed by our structural frame warranty and lifetime finish re-oiling guidance from the atelier.",
  },
];

export function StorefrontClient({
  initialCategories,
  initialProducts,
  settings,
}: StorefrontClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shortlist, setShortlist] = useState<InquiryItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Showroom / Consultation form state
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formCity, setFormCity] = useState("");
  const [formType, setFormType] = useState<"consultation" | "quote" | "contact">("consultation");
  const [formMessage, setFormMessage] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Parallax hero
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.09]);

  // Restore shortlist
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as InquiryItem[];
        if (Array.isArray(parsed)) setShortlist(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shortlist));
    } catch {
      // Ignore storage errors
    }
  }, [shortlist]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const addToShortlist = (product: Product) => {
    setShortlist((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(50, item.quantity + 1) }
            : item,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          quantity: 1,
          imageUrl: product.images[0] ?? "/images/product-sofa.jpg",
        },
      ];
    });
    showToast(`Added "${product.name}" to shortlist`);
  };

  const updateShortlistQty = (productId: number, delta: number) => {
    setShortlist((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeShortlistItem = (productId: number) => {
    setShortlist((prev) => prev.filter((item) => item.productId !== productId));
  };

  const totalShortlistCount = shortlist.reduce((s, item) => s + item.quantity, 0);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      const catMatch =
        selectedCategory === "all" || p.category_slug === selectedCategory;
      const queryMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        (p.category_name ?? "").toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => {
      if (b.is_featured !== a.is_featured) return b.is_featured - a.is_featured;
      return a.sort_order - b.sort_order;
    });
  }, [initialProducts, selectedCategory, searchQuery, sortBy]);

  const jumpToCategory = (slug: string) => {
    setSelectedCategory(slug);
    const el = document.getElementById("collection");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const waGeneralUrl = settings.contact_whatsapp
    ? buildWhatsAppUrl(
        settings.contact_whatsapp,
        `Hello ${settings.brand_name}, I would love to discuss bespoke furniture for my home.`,
      )
    : null;

  const instagramHref = safeExternalUrl(settings.instagram_url);

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiry_type: formType,
          customer_name: formName,
          phone: formPhone,
          email: formEmail,
          city: formCity,
          message: formMessage,
          items: [],
        }),
      });
      const data = (await res.json()) as { id?: number; error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Unable to send your request.");
        return;
      }
      setFormSuccess(data.id ?? 1);
      setFormName("");
      setFormPhone("");
      setFormEmail("");
      setFormCity("");
      setFormMessage("");
    } catch {
      setFormError("Connection error. Please try again.");
    } finally {
      setFormSubmitting(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF6F0] text-[#2D1B12]">
        {/* Top Announcement Bar */}
        <AnimatePresence>
          {showAnnouncement && settings.announcement_text && (
            <motion.div
              initial={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="relative overflow-hidden bg-[#2D1B12] text-[#FAF6F0]"
            >
              <div className="mx-auto flex max-w-7xl items-center justify-center px-10 py-2 text-center text-[10px] font-medium uppercase tracking-[0.24em] text-[#E5CEA0] sm:text-[11px]">
                <span>{settings.announcement_text}</span>
                <button
                  type="button"
                  onClick={() => setShowAnnouncement(false)}
                  aria-label="Dismiss announcement"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#C8B09C] transition hover:text-[#FAF6F0]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Primary Sticky Navigation */}
        <header
          className={`sticky top-0 z-40 transition-all duration-300 ${
            scrolled
              ? "border-b border-[#3D2519]/12 bg-[#FAF6F0]/92 py-3 shadow-[0_8px_30px_-20px_rgba(32,19,12,0.3)] backdrop-blur-md"
              : "border-b border-[#3D2519]/8 bg-[#FAF6F0]/80 py-4 backdrop-blur-sm"
          }`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
            <a href="#top" className="transition hover:opacity-85">
              <BrandLogo compact={scrolled} creditText={settings.brand_credit} />
            </a>

            <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
              {[
                { label: "Collections", href: "#collections" },
                { label: "Signature", href: "#collection" },
                { label: "Craftsmanship", href: "#craft" },
                { label: "Lookbook", href: "#lookbook" },
                { label: "Showroom", href: "#contact" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="relative py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-[#513324] transition hover:text-[#2D1B12] after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[#C19A5B] after:transition-all after:duration-300 hover:after:w-full"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (!searchOpen) {
                    const el = document.getElementById("collection");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                aria-label="Search collection"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#3D2519]/12 bg-[#FDFBF8]/80 text-[#3D2519] transition hover:border-[#C19A5B] hover:bg-white"
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open inquiry shortlist"
                className="relative flex h-10 items-center gap-2 rounded-full border border-[#3D2519]/15 bg-[#3D2519] px-3.5 text-[#FAF6F0] transition hover:bg-[#2D1B12] sm:px-4"
              >
                <ShoppingBag className="h-4 w-4 text-[#E5CEA0]" />
                <span className="hidden text-[10px] font-semibold uppercase tracking-[0.2em] sm:inline">
                  Shortlist
                </span>
                {totalShortlistCount > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C19A5B] px-1 text-[10px] font-bold text-[#20130C]">
                    {totalShortlistCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#3D2519]/15 bg-[#FDFBF8] text-[#2D1B12] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex flex-col justify-between bg-[#2D1B12] px-6 py-8 text-[#FAF6F0]"
            >
              <div className="flex items-center justify-between">
                <BrandLogo variant="light" compact creditText={settings.brand_credit} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF6F0]/20 text-[#FAF6F0]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-6">
                {[
                  { label: "Collections", href: "#collections" },
                  { label: "Signature Pieces", href: "#collection" },
                  { label: "Craftsmanship", href: "#craft" },
                  { label: "Showroom Lookbook", href: "#lookbook" },
                  { label: "Book a Visit", href: "#contact" },
                ].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="border-b border-[#FAF6F0]/10 pb-4 font-serif text-4xl font-light text-[#FAF6F0] transition hover:text-[#E5CEA0]"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[#C8B09C]">
                <span>{settings.brand_tagline}</span>
                <Link
                  href="/admin/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[#E5CEA0] underline underline-offset-4"
                >
                  Admin
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Section */}
        <main id="top">
          <section
            ref={heroRef}
            className="relative flex min-h-[82vh] w-full items-center overflow-hidden bg-[#ECE3D5] lg:min-h-[88vh]"
          >
            {/* Parallax Background Photograph */}
            <motion.div
              style={{ y: heroImageY, scale: heroImageScale }}
              className="absolute inset-0 will-change-transform"
            >
              <img
                src="/images/hero-living.jpg"
                alt="Sun-drenched architectural living room crafted by Ali Furniture Mart"
                className="h-full w-full object-cover object-right md:object-center"
              />
            </motion.div>

            {/* Left Editorial Warm Ivory Scrim (preserves bright open right-side room shot) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#FAF6F0]/95 via-[#FAF6F0]/78 to-[#FAF6F0]/15 sm:via-[#FAF6F0]/68 lg:via-[#FAF6F0]/48 lg:to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#FAF6F0] to-transparent"
            />

            {/* Hero Copy */}
            <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
              <div className="max-w-xl">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: ATELIER_EASE }}
                  className="inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.32em] text-[#826230] sm:text-[11px]"
                >
                  <span className="inline-block h-px w-8 bg-[#C19A5B]" />
                  <span>{settings.hero_eyebrow}</span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.85, delay: 0.08, ease: ATELIER_EASE }}
                  className="mt-5 font-serif text-5xl font-medium leading-[1.03] tracking-[-0.015em] text-[#2D1B12] sm:text-6xl lg:text-[72px]"
                >
                  {settings.hero_headline}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.75, delay: 0.18, ease: ATELIER_EASE }}
                  className="mt-4 font-serif text-xl italic text-[#826230] sm:text-2xl"
                >
                  “{settings.brand_tagline}”
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.75, delay: 0.25, ease: ATELIER_EASE }}
                  className="mt-4 max-w-md text-[15px] leading-relaxed text-[#513324]"
                >
                  {settings.hero_subheadline}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.75, delay: 0.34, ease: ATELIER_EASE }}
                  className="mt-9 flex flex-wrap items-center gap-3.5"
                >
                  <a
                    href="#collection"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[#3D2519] px-7 py-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FAF6F0] shadow-[0_14px_30px_-14px_rgba(32,19,12,0.5)] transition hover:bg-[#2D1B12]"
                  >
                    <span>{settings.hero_primary_cta}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5CEA0] transition group-hover:translate-x-0.5" />
                  </a>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 rounded-full border border-[#3D2519]/25 bg-[#FAF6F0]/80 px-7 py-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#2D1B12] backdrop-blur-sm transition hover:border-[#C19A5B] hover:bg-white"
                  >
                    {settings.hero_secondary_cta}
                  </a>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.9, delay: 0.5 }}
                  className="mt-10 flex items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#6D4734]"
                >
                  <span>{settings.brand_name}</span>
                  <span className="h-1 w-1 rounded-full bg-[#C19A5B]" />
                  <span className="text-[#A67F43]">{settings.brand_credit}</span>
                </motion.div>
              </div>
            </div>
          </section>

          {/* Subtle Editorial Divider Band */}
          <div className="border-y border-[#3D2519]/10 bg-[#FDFBF8]">
            <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[#3D2519]/8 text-center sm:grid-cols-4 sm:divide-y-0">
              {[
                { label: "Timber", value: "Solid Walnut & Teak" },
                { label: "Upholstery", value: "Belgian Linen & Bouclé" },
                { label: "Tailoring", value: "Made to Measure" },
                { label: "Delivery", value: "White-Glove Care" },
              ].map((item) => (
                <div key={item.label} className="px-4 py-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#A67F43]">
                    {item.label}
                  </p>
                  <p className="mt-1 font-serif text-base font-medium text-[#2D1B12] sm:text-lg">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Curated Collections Grid */}
          <section id="collections" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <AtelierReveal>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#A67F43]">
                  Curated Rooms
                </p>
                <h2 className="mt-2 font-serif text-4xl font-medium leading-[1.08] text-[#2D1B12] sm:text-5xl">
                  Shop by Collection
                </h2>
              </AtelierReveal>
              <AtelierReveal delay={0.1}>
                <p className="max-w-sm text-sm leading-relaxed text-[#6D4734]">
                  Thoughtfully proportioned silhouettes conceived to bring warmth, serenity, and architectural rhythm to every room.
                </p>
              </AtelierReveal>
            </div>
            <GoldRuleDraw className="mt-7 mb-12" />

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {initialCategories.map((cat, idx) => (
                <AtelierReveal key={cat.id} delay={(idx % 3) * 0.08}>
                  <button
                    type="button"
                    onClick={() => jumpToCategory(cat.slug)}
                    className="group relative block w-full overflow-hidden rounded-2xl border border-[#3D2519]/10 bg-[#F3ECE1] text-left shadow-[0_14px_38px_-24px_rgba(45,27,18,0.28)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_56px_-22px_rgba(32,19,12,0.34)]"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden">
                      <img
                        src={safeImageUrl(cat.image_url)}
                        alt={cat.name}
                        className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#20130C]/82 via-[#20130C]/20 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-[#FAF6F0]">
                      <div className="flex items-end justify-between gap-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E5CEA0]">
                            {cat.product_count ?? 0}{" "}
                            {(cat.product_count ?? 0) === 1 ? "Piece" : "Pieces"}
                          </p>
                          <h3 className="mt-1 font-serif text-3xl font-medium leading-none">
                            {cat.name}
                          </h3>
                          {cat.description && (
                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#E8DCCB]">
                              {cat.description}
                            </p>
                          )}
                        </div>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5CEA0]/50 bg-[#20130C]/40 text-[#E5CEA0] backdrop-blur-sm transition duration-300 group-hover:border-[#E5CEA0] group-hover:bg-[#C19A5B] group-hover:text-[#20130C]">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>
                    </div>
                  </button>
                </AtelierReveal>
              ))}
            </div>
          </section>

          {/* Signature Catalog Showcase */}
          <section
            id="collection"
            className="border-y border-[#3D2519]/10 bg-[#FDFBF8] py-20 lg:py-28"
          >
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <AtelierReveal>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#A67F43]">
                    Atelier Catalogue
                  </p>
                  <h2 className="mt-2 font-serif text-4xl font-medium leading-[1.08] text-[#2D1B12] sm:text-5xl">
                    Signature Pieces
                  </h2>
                </AtelierReveal>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative min-w-[210px] flex-1 sm:flex-none">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A634D]" />
                    <input
                      type="search"
                      autoFocus={searchOpen}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search walnut, sofa, dining..."
                      className="w-full rounded-full border border-[#3D2519]/15 bg-[#FAF6F0] py-2.5 pl-9 pr-4 text-xs text-[#2D1B12] placeholder-[#AA8871] focus:border-[#C19A5B] focus:bg-white focus:outline-none sm:w-60"
                    />
                  </div>
                  <select
                    aria-label="Sort pieces"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as "featured" | "price_asc" | "price_desc")
                    }
                    className="rounded-full border border-[#3D2519]/15 bg-[#FAF6F0] px-4 py-2.5 text-xs font-medium text-[#3D2519] focus:border-[#C19A5B] focus:outline-none"
                  >
                    <option value="featured">Curated Order</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {/* Category Filter Tabs with shared Gold underline */}
              <div className="no-scrollbar mt-8 flex items-center gap-2 overflow-x-auto border-b border-[#3D2519]/10 pb-3">
                {[
                  { slug: "all", name: "All Pieces" },
                  ...initialCategories.map((c) => ({ slug: c.slug, name: c.name })),
                ].map((tab) => {
                  const active = selectedCategory === tab.slug;
                  return (
                    <button
                      key={tab.slug}
                      type="button"
                      onClick={() => setSelectedCategory(tab.slug)}
                      className={`relative whitespace-nowrap px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
                        active
                          ? "text-[#2D1B12]"
                          : "text-[#8A634D] hover:text-[#3D2519]"
                      }`}
                    >
                      {tab.name}
                      {active && (
                        <motion.span
                          layoutId="afm-category-indicator"
                          transition={{ duration: 0.35, ease: ATELIER_EASE }}
                          className="absolute inset-x-2 -bottom-3 h-[2px] bg-[#C19A5B]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Product Grid */}
              {filteredProducts.length === 0 ? (
                <div className="mt-14 rounded-2xl border border-dashed border-[#3D2519]/20 bg-[#FAF6F0] px-6 py-16 text-center">
                  <Sparkles className="mx-auto h-7 w-7 text-[#C19A5B]" />
                  <h3 className="mt-4 font-serif text-2xl text-[#2D1B12]">
                    No matching pieces found
                  </h3>
                  <p className="mt-1 text-sm text-[#6D4734]">
                    Try clearing your search or selecting another collection.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("all");
                      setSearchQuery("");
                    }}
                    className="mt-6 rounded-full border border-[#3D2519]/25 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#3D2519] transition hover:bg-[#3D2519] hover:text-[#FAF6F0]"
                  >
                    Show All Pieces
                  </button>
                </div>
              ) : (
                <motion.div
                  layout
                  className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredProducts.map((product) => (
                      <motion.article
                        key={product.id}
                        layout
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.42, ease: ATELIER_EASE }}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-[#3D2519]/10 bg-[#FAF6F0] transition duration-300 hover:-translate-y-1 hover:border-[#C19A5B]/45 hover:shadow-[0_22px_50px_-24px_rgba(45,27,18,0.28)]"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-[#F3ECE1]">
                          <button
                            type="button"
                            onClick={() => setQuickViewProduct(product)}
                            className="block h-full w-full text-left"
                            aria-label={`Quick view ${product.name}`}
                          >
                            <img
                              src={safeImageUrl(product.images[0])}
                              alt={product.name}
                              className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                            />
                          </button>
                          {product.badge && (
                            <span className="pointer-events-none absolute left-4 top-4 rounded-full border border-[#E5CEA0]/55 bg-[#2D1B12]/82 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E5CEA0] backdrop-blur-sm">
                              {product.badge}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => addToShortlist(product)}
                            className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0]/95 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2D1B12] shadow-md backdrop-blur transition hover:bg-[#3D2519] hover:text-[#FAF6F0]"
                          >
                            <Plus className="h-3.5 w-3.5 text-[#A67F43]" />
                            Shortlist
                          </button>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.2em]">
                              <span className="text-[#A67F43]">
                                {product.category_name || "Collection"}
                              </span>
                              <span className="text-[#8A634D]">
                                {STOCK_STATUS_LABELS[product.stock_status] ??
                                  product.stock_status}
                              </span>
                            </div>

                            <h3 className="mt-2 font-serif text-2xl font-medium leading-snug text-[#2D1B12]">
                              <Link
                                href={`/products/${product.slug}`}
                                className="transition hover:text-[#826230]"
                              >
                                {product.name}
                              </Link>
                            </h3>

                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#6D4734]">
                              {product.short_description}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-[#3D2519]/10 pt-4">
                            <div className="flex items-baseline gap-2">
                              <span className="font-serif text-xl font-medium text-[#2D1B12]">
                                {formatPrice(
                                  product.price,
                                  settings.currency_symbol,
                                  settings.currency_code,
                                )}
                              </span>
                              {product.compare_at_price &&
                                product.compare_at_price > product.price && (
                                  <span className="text-xs text-[#AA8871] line-through">
                                    {formatPrice(
                                      product.compare_at_price,
                                      settings.currency_symbol,
                                      settings.currency_code,
                                    )}
                                  </span>
                                )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setQuickViewProduct(product)}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#513324] transition hover:text-[#A67F43]"
                            >
                              Quick View
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.article>
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          </section>

          {/* Craftsmanship & Azhar Ali Story */}
          <section id="craft" className="atelier-grain mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <AtelierReveal className="relative lg:col-span-6">
                <div className="relative overflow-hidden rounded-2xl border border-[#3D2519]/12 bg-[#F3ECE1] shadow-[0_28px_60px_-28px_rgba(32,19,12,0.38)]">
                  <img
                    src="/images/craft-atelier.jpg"
                    alt="Hand-cut solid walnut dovetail joinery inside the Ali Furniture Mart atelier"
                    className="aspect-[3/4] w-full object-cover"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-4 -right-4 -z-10 h-44 w-44 rounded-2xl border border-[#C19A5B]/55"
                />
                <div className="absolute bottom-6 left-6 rounded-xl border border-[#E5CEA0]/45 bg-[#2D1B12]/90 px-5 py-3.5 text-[#FAF6F0] backdrop-blur">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#E5CEA0]">
                    Atelier Signature
                  </p>
                  <p className="mt-0.5 font-serif text-lg">
                    {settings.brand_credit}
                  </p>
                </div>
              </AtelierReveal>

              <AtelierReveal delay={0.12} className="lg:col-span-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#A67F43]">
                  The Atelier Philosophy
                </p>
                <h2 className="mt-3 font-serif text-4xl font-medium leading-[1.08] text-[#2D1B12] sm:text-5xl">
                  {settings.craft_headline}
                </h2>
                <GoldRuleDraw className="my-6 max-w-xs" />
                <p className="text-[15px] leading-[1.85] text-[#513324]">
                  {settings.craft_body}
                </p>

                <div className="mt-9 grid grid-cols-3 gap-4 border-y border-[#3D2519]/12 py-6">
                  <div>
                    <p className="font-serif text-3xl font-medium text-[#2D1B12] sm:text-4xl">
                      {settings.craft_years}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A634D]">
                      Years of Craft
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-3xl font-medium text-[#2D1B12] sm:text-4xl">
                      {settings.craft_pieces}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A634D]">
                      Homes Furnished
                    </p>
                  </div>
                  <div>
                    <p className="font-serif text-3xl font-medium text-[#2D1B12] sm:text-4xl">
                      {settings.craft_warranty}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A634D]">
                      Frame Warranty
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 rounded-full bg-[#3D2519] px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FAF6F0] transition hover:bg-[#2D1B12]"
                  >
                    Commission a Custom Piece
                    <ArrowRight className="h-3.5 w-3.5 text-[#E5CEA0]" />
                  </a>
                </div>
              </AtelierReveal>
            </div>
          </section>

          {/* Editorial Lookbook Banner + Pillars */}
          <section id="lookbook" className="bg-[#2D1B12] py-20 text-[#FAF6F0] lg:py-28">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <AtelierReveal>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#E5CEA0]">
                    Architectural Spaces
                  </p>
                  <h2 className="mt-2 font-serif text-4xl font-medium leading-[1.08] text-[#FAF6F0] sm:text-5xl">
                    Inside the Flagship Gallery
                  </h2>
                </AtelierReveal>
                <AtelierReveal delay={0.1}>
                  <p className="max-w-sm text-sm leading-relaxed text-[#E8DCCB]">
                    Experience timber grain, honed travertine veining, and hand-loomed ivory bouclé in natural daylight.
                  </p>
                </AtelierReveal>
              </div>

              <AtelierReveal delay={0.12} className="mt-10 overflow-hidden rounded-2xl border border-[#E5CEA0]/25">
                <img
                  src="/images/showroom-lookbook.jpg"
                  alt="Ali Furniture Mart arched warm ivory showroom gallery"
                  className="aspect-[16/9] w-full object-cover"
                />
              </AtelierReveal>

              <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {PILLARS.map((pillar, idx) => {
                  const Icon = pillar.icon;
                  return (
                    <AtelierReveal
                      key={pillar.title}
                      delay={idx * 0.08}
                      className="rounded-2xl border border-[#E5CEA0]/18 bg-[#3D2519]/50 p-6"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5CEA0]/30 bg-[#2D1B12] text-[#E5CEA0]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-5 font-serif text-2xl font-medium text-[#FAF6F0]">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#E8DCCB]">
                        {pillar.body}
                      </p>
                    </AtelierReveal>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Private Consultation & Showroom Contact */}
          <section id="contact" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid grid-cols-1 gap-10 overflow-hidden rounded-3xl border border-[#3D2519]/12 bg-[#FDFBF8] shadow-[0_24px_60px_-30px_rgba(45,27,18,0.22)] lg:grid-cols-12">
              {/* Showroom Details */}
              <div className="flex flex-col justify-between bg-[#F3ECE1] p-8 sm:p-10 lg:col-span-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#A67F43]">
                    Private Concierge
                  </p>
                  <h2 className="mt-2 font-serif text-4xl font-medium leading-[1.08] text-[#2D1B12]">
                    Visit the Showroom
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#6D4734]">
                    Reserve a one-on-one consultation with our interior specialists for custom dimensions, wood stains, and fabric samples.
                  </p>

                  <div className="gold-rule-left my-7" />

                  <div className="space-y-4 text-sm text-[#3D2519]">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A634D]">
                          Showroom
                        </p>
                        <p className="mt-0.5">{settings.showroom_address}</p>
                        {settings.showroom_city && (
                          <p className="text-xs text-[#6D4734]">{settings.showroom_city}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A634D]">
                          Opening Hours
                        </p>
                        <p className="mt-0.5">{settings.showroom_hours}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A634D]">
                          Telephone
                        </p>
                        <a
                          href={`tel:${settings.contact_phone.replace(/[^\d+]/g, "")}`}
                          className="mt-0.5 block hover:text-[#A67F43]"
                        >
                          {settings.contact_phone}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A634D]">
                          Email
                        </p>
                        <a
                          href={`mailto:${settings.contact_email}`}
                          className="mt-0.5 block break-all hover:text-[#A67F43]"
                        >
                          {settings.contact_email}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {(waGeneralUrl || instagramHref) && (
                  <div className="mt-8 flex flex-wrap gap-2.5 pt-4">
                    {waGeneralUrl && (
                      <a
                        href={waGeneralUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-[#3D2519] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF6F0] transition hover:bg-[#2D1B12]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#E5CEA0]" />
                        WhatsApp
                      </a>
                    )}
                    {instagramHref && (
                      <a
                        href={instagramHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-[#3D2519]/20 bg-[#FAF6F0] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3D2519] transition hover:border-[#C19A5B]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-3.5 w-3.5 text-[#A67F43]"
                          aria-hidden="true"
                        >
                          <rect x="2" y="2" width="20" height="20" rx="5" />
                          <circle cx="12" cy="12" r="4" />
                          <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
                        </svg>
                        Instagram
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Consultation Form */}
              <div className="p-8 sm:p-10 lg:col-span-7">
                {formSuccess ? (
                  <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#C19A5B]/40 bg-[#F3ECE1] text-[#A67F43]">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <h3 className="mt-5 font-serif text-3xl font-medium text-[#2D1B12]">
                      Thank You for Reaching Out
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#6D4734]">
                      Your inquiry (Ref #{formSuccess}) has been saved. Our showroom team will contact you shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFormSuccess(null)}
                      className="mt-7 rounded-full border border-[#3D2519]/25 px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#3D2519] transition hover:bg-[#3D2519] hover:text-[#FAF6F0]"
                    >
                      Send Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#A67F43]">
                        Start a Conversation
                      </p>
                      <h3 className="mt-1 font-serif text-3xl font-medium text-[#2D1B12]">
                        Book a Consultation or Quote
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {(
                        [
                          { id: "consultation", label: "Showroom Visit" },
                          { id: "quote", label: "Custom Quote" },
                          { id: "contact", label: "General Inquiry" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFormType(opt.id)}
                          className={`rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                            formType === opt.id
                              ? "bg-[#3D2519] text-[#FAF6F0]"
                              : "border border-[#3D2519]/15 bg-[#FAF6F0] text-[#6D4734] hover:border-[#C19A5B]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="afm-label" htmlFor="c-name">
                          Full Name *
                        </label>
                        <input
                          id="c-name"
                          required
                          className="afm-input"
                          placeholder="Your name"
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="afm-label" htmlFor="c-phone">
                          Phone / WhatsApp *
                        </label>
                        <input
                          id="c-phone"
                          required
                          className="afm-input"
                          placeholder="+91 ..."
                          value={formPhone}
                          onChange={(e) => setFormPhone(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="afm-label" htmlFor="c-email">
                          Email
                        </label>
                        <input
                          id="c-email"
                          type="email"
                          className="afm-input"
                          placeholder="you@example.com"
                          value={formEmail}
                          onChange={(e) => setFormEmail(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="afm-label" htmlFor="c-city">
                          City
                        </label>
                        <input
                          id="c-city"
                          className="afm-input"
                          placeholder="Your city"
                          value={formCity}
                          onChange={(e) => setFormCity(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="afm-label" htmlFor="c-message">
                        Tell Us About Your Space
                      </label>
                      <textarea
                        id="c-message"
                        rows={4}
                        className="afm-input resize-none"
                        placeholder="Room type, preferred pieces, custom dimensions, or ideal visiting date..."
                        value={formMessage}
                        onChange={(e) => setFormMessage(e.target.value)}
                      />
                    </div>

                    {formError && (
                      <p className="rounded-xl border border-[#8A3430]/20 bg-[#FAEAE9] px-4 py-2.5 text-xs text-[#8A3430]">
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={formSubmitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3D2519] px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#FAF6F0] transition hover:bg-[#2D1B12] disabled:opacity-60 sm:w-auto"
                    >
                      {formSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Submit Inquiry
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        </main>

        {/* Rich Walnut Footer */}
        <footer className="border-t border-[#E5CEA0]/25 bg-[#20130C] text-[#FAF6F0]">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
              <div className="md:col-span-5">
                <BrandLogo variant="light" creditText={settings.brand_credit} />
                <p className="mt-4 font-serif text-xl italic text-[#E5CEA0]">
                  “{settings.brand_tagline}”
                </p>
                <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#C8B09C]">
                  Timeless solid walnut, travertine, and ivory upholstered pieces crafted to bring enduring warmth into every room of your home.
                </p>
              </div>

              <div className="md:col-span-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E5CEA0]">
                  Collections
                </p>
                <ul className="mt-4 space-y-2.5 text-xs text-[#E8DCCB]">
                  {initialCategories.slice(0, 6).map((cat) => (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => jumpToCategory(cat.slug)}
                        className="transition hover:text-[#E5CEA0]"
                      >
                        {cat.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E5CEA0]">
                  Showroom & Atelier
                </p>
                <ul className="mt-4 space-y-2.5 text-xs text-[#E8DCCB]">
                  <li>{settings.showroom_address}</li>
                  <li>{settings.showroom_hours}</li>
                  <li>{settings.contact_phone}</li>
                  <li>{settings.contact_email}</li>
                </ul>
              </div>
            </div>

            <div className="gold-rule my-10 opacity-40" />

            <div className="flex flex-col items-start justify-between gap-4 text-[11px] text-[#C8B09C] sm:flex-row sm:items-center">
              <p>
                © {new Date().getFullYear()} {settings.brand_name}. All rights reserved.{" "}
                <span className="text-[#E5CEA0]">{settings.brand_credit}</span>
              </p>
              <div className="flex items-center gap-6">
                <a href="#top" className="transition hover:text-[#FAF6F0]">
                  Back to Top
                </a>
                <Link
                  href="/admin/login"
                  className="text-[#E5CEA0] transition hover:underline hover:underline-offset-4"
                >
                  Admin Portal
                </Link>
              </div>
            </div>
          </div>
        </footer>

        {/* Quick View Modal */}
        <ProductModal
          product={quickViewProduct}
          settings={settings}
          onClose={() => setQuickViewProduct(null)}
          onAddToInquiry={addToShortlist}
        />

        {/* Slide-over Inquiry Shortlist Drawer */}
        <InquiryDrawer
          open={drawerOpen}
          items={shortlist}
          settings={settings}
          onClose={() => setDrawerOpen(false)}
          onUpdateQty={updateShortlistQty}
          onRemove={removeShortlistItem}
          onClear={() => setShortlist([])}
        />

        {/* Subtle Floating Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#E5CEA0]/45 bg-[#2D1B12] px-5 py-2.5 text-xs font-medium text-[#FAF6F0] shadow-xl"
            >
              <Check className="h-3.5 w-3.5 text-[#E5CEA0]" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
