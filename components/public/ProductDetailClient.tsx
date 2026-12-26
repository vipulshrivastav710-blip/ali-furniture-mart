"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  MessageCircle,
  Ruler,
  ShieldCheck,
} from "lucide-react";
import type { Product, StoreSettings } from "@/lib/types";
import {
  STOCK_STATUS_LABELS,
  buildWhatsAppUrl,
  formatPrice,
  safeImageUrl,
} from "@/lib/slug";
import { BrandLogo } from "@/components/brand/Logo";
import { ATELIER_EASE } from "./MotionPrimitives";

interface ProductDetailClientProps {
  product: Product;
  related: Product[];
  settings: StoreSettings;
}

export function ProductDetailClient({
  product,
  related,
  settings,
}: ProductDetailClientProps) {
  const images =
    product.images.length > 0
      ? product.images.map(safeImageUrl)
      : ["/images/product-sofa.jpg"];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const waUrl = settings.contact_whatsapp
    ? buildWhatsAppUrl(
        settings.contact_whatsapp,
        `Hello ${settings.brand_name}, I'm interested in "${product.name}" (${product.sku || product.slug}).`,
      )
    : null;

  async function submitProductInquiry(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiry_type: "product",
          customer_name: name,
          phone,
          email,
          message,
          items: [
            {
              productId: product.id,
              slug: product.slug,
              name: product.name,
              price: product.price,
              quantity: 1,
              imageUrl: images[0],
            },
          ],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to send inquiry");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2D1B12]">
      <header className="sticky top-0 z-30 border-b border-[#3D2519]/10 bg-[#FAF6F0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="transition hover:opacity-80">
            <BrandLogo compact creditText={settings.brand_credit} />
          </Link>
          <Link
            href="/#collection"
            className="inline-flex items-center gap-2 rounded-full border border-[#3D2519]/15 bg-[#FDFBF8] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3D2519] transition hover:border-[#C19A5B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Collection
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Gallery */}
          <div className="space-y-4 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: ATELIER_EASE }}
              className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#3D2519]/10 bg-[#F3ECE1]"
            >
              <img
                src={images[selectedIdx] ?? images[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
              {product.badge && (
                <span className="absolute left-5 top-5 rounded-full border border-[#E5CEA0]/60 bg-[#2D1B12]/85 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E5CEA0]">
                  {product.badge}
                </span>
              )}
            </motion.div>

            {images.length > 1 && (
              <div className="flex flex-wrap gap-3">
                {images.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setSelectedIdx(i)}
                    className={`h-20 w-28 overflow-hidden rounded-xl border-2 transition ${
                      selectedIdx === i
                        ? "border-[#C19A5B]"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Direct Inquiry */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#A67F43]">
              <span>{product.category_name || "Collection"}</span>
              {product.sku && (
                <>
                  <span className="text-[#C8B09C]">•</span>
                  <span className="text-[#8A634D]">{product.sku}</span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-serif text-4xl font-medium leading-[1.08] text-[#2D1B12] sm:text-5xl">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="font-serif text-3xl font-medium text-[#3D2519]">
                {formatPrice(
                  product.price,
                  settings.currency_symbol,
                  settings.currency_code,
                )}
              </span>
              {product.compare_at_price && product.compare_at_price > product.price && (
                <span className="text-base text-[#AA8871] line-through">
                  {formatPrice(
                    product.compare_at_price,
                    settings.currency_symbol,
                    settings.currency_code,
                  )}
                </span>
              )}
              <span className="rounded-full border border-[#3D2519]/15 bg-[#F3ECE1] px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#513324]">
                {STOCK_STATUS_LABELS[product.stock_status] ?? product.stock_status}
              </span>
            </div>

            <div className="gold-rule-left my-6" />

            <p className="text-[15px] leading-relaxed text-[#513324]">
              {product.description || product.short_description}
            </p>

            <div className="mt-6 space-y-3 rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8] p-5 text-sm">
              {product.dimensions && (
                <div className="flex items-start gap-3">
                  <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A634D]">
                      Dimensions
                    </p>
                    <p className="text-[#2D1B12]">{product.dimensions}</p>
                  </div>
                </div>
              )}
              {product.material && (
                <div className="flex items-start gap-3">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A634D]">
                      Materials & Finish
                    </p>
                    <p className="text-[#2D1B12]">
                      {product.material}
                      {product.finish ? ` — ${product.finish}` : ""}
                    </p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A634D]">
                    Estimated Lead Time
                  </p>
                  <p className="text-[#2D1B12]">{product.lead_time || "4–6 weeks"}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A67F43]" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A634D]">
                    Craft Assurance
                  </p>
                  <p className="text-[#2D1B12]">
                    Custom sizing, upholstery & timber tone available on request
                  </p>
                </div>
              </div>
            </div>

            {product.specs.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {product.specs.map((spec, idx) => (
                  <div
                    key={`${spec.label}-${idx}`}
                    className="rounded-xl border border-[#3D2519]/10 bg-[#F3ECE1]/50 px-3.5 py-3"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A634D]">
                      {spec.label}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#2D1B12]">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Direct Piece Inquiry Form */}
            <div className="mt-8 rounded-2xl border border-[#3D2519]/12 bg-[#FDFBF8] p-6 shadow-[0_12px_40px_-20px_rgba(45,27,18,0.16)]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#A67F43]">
                Bespoke Order & Quote
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[#2D1B12]">
                Inquire About This Piece
              </h2>

              {sent ? (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#C19A5B]/35 bg-[#F3ECE1] p-4 text-sm text-[#3D2519]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#A67F43]" />
                  <div>
                    <p className="font-medium">Inquiry sent to our atelier.</p>
                    <p className="mt-0.5 text-xs text-[#6D4734]">
                      We will reply with finish swatches, pricing, and delivery timelines.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={submitProductInquiry} className="mt-5 space-y-3">
                  <div>
                    <label className="afm-label" htmlFor="p-name">
                      Full Name *
                    </label>
                    <input
                      id="p-name"
                      required
                      className="afm-input"
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="afm-label" htmlFor="p-phone">
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="p-phone"
                        required
                        className="afm-input"
                        placeholder="+91 ..."
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="afm-label" htmlFor="p-email">
                        Email
                      </label>
                      <input
                        id="p-email"
                        type="email"
                        className="afm-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="afm-label" htmlFor="p-notes">
                      Customizations / Notes
                    </label>
                    <textarea
                      id="p-notes"
                      rows={2}
                      className="afm-input resize-none"
                      placeholder="Custom dimensions, fabric preference, delivery city..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </div>
                  {error && (
                    <p className="rounded-lg bg-[#FAEAE9] px-3 py-2 text-xs text-[#8A3430]">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3D2519] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#FAF6F0] transition hover:bg-[#2D1B12] disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Request Bespoke Quote
                  </button>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-[#C19A5B]/50 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#826230] transition hover:bg-[#F3ECE1]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Chat on WhatsApp
                    </a>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Related Pieces */}
        {related.length > 0 && (
          <section className="mt-20 border-t border-[#3D2519]/10 pt-14">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#A67F43]">
              Continue Exploring
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#2D1B12]">
              Complementary Pieces
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  className="group overflow-hidden rounded-2xl border border-[#3D2519]/10 bg-[#FDFBF8] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(45,27,18,0.22)]"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F3ECE1]">
                    <img
                      src={safeImageUrl(item.images[0])}
                      alt={item.name}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A67F43]">
                      {item.category_name || "Collection"}
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-medium text-[#2D1B12]">
                      {item.name}
                    </h3>
                    <p className="mt-2 text-sm text-[#513324]">
                      {formatPrice(
                        item.price,
                        settings.currency_symbol,
                        settings.currency_code,
                      )}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
