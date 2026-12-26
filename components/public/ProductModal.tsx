"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  MessageCircle,
  Plus,
  Ruler,
  X,
} from "lucide-react";
import type { Product, StoreSettings } from "@/lib/types";
import {
  STOCK_STATUS_LABELS,
  buildWhatsAppUrl,
  formatPrice,
  safeImageUrl,
} from "@/lib/slug";
import { ATELIER_EASE } from "./MotionPrimitives";

interface ProductModalProps {
  product: Product | null;
  settings: StoreSettings;
  onClose: () => void;
  onAddToInquiry: (product: Product) => void;
}

export function ProductModal({
  product,
  settings,
  onClose,
  onAddToInquiry,
}: ProductModalProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setActiveImage(0);
    setJustAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [product, onClose]);

  const images =
    product && product.images.length > 0
      ? product.images.map(safeImageUrl)
      : ["/images/product-sofa.jpg"];

  const waUrl =
    product && settings.contact_whatsapp
      ? buildWhatsAppUrl(
          settings.contact_whatsapp,
          `Hello ${settings.brand_name}, I would like to inquire about "${product.name}" (${product.sku || product.slug}).`,
        )
      : null;

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20130C]/60 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
        >
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.38, ease: ATELIER_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid max-h-[92vh] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-[#3D2519]/15 bg-[#FAF6F0] shadow-[0_32px_90px_-24px_rgba(32,19,12,0.45)] lg:grid-cols-12"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product view"
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[#3D2519]/15 bg-[#FAF6F0]/90 text-[#2D1B12] backdrop-blur transition hover:border-[#C19A5B] hover:bg-[#FFFFFF]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Gallery Panel */}
            <div className="relative flex flex-col bg-[#F3ECE1] lg:col-span-7">
              <div className="relative aspect-[4/3] w-full overflow-hidden lg:h-full lg:min-h-[460px]">
                <img
                  src={images[activeImage] ?? images[0]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
                {product.badge && (
                  <span className="absolute left-5 top-5 rounded-full border border-[#E5CEA0]/60 bg-[#2D1B12]/85 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E5CEA0] backdrop-blur">
                    {product.badge}
                  </span>
                )}
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImage((i) => (i - 1 + images.length) % images.length)
                      }
                      aria-label="Previous image"
                      className="absolute left-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#FAF6F0]/85 text-[#2D1B12] shadow-sm backdrop-blur transition hover:bg-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveImage((i) => (i + 1) % images.length)}
                      aria-label="Next image"
                      className="absolute right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#FAF6F0]/85 text-[#2D1B12] shadow-sm backdrop-blur transition hover:bg-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 border-t border-[#3D2519]/10 bg-[#F3ECE1] p-3">
                  {images.map((src, idx) => (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      className={`relative h-14 w-20 overflow-hidden rounded-lg border-2 transition ${
                        idx === activeImage
                          ? "border-[#C19A5B]"
                          : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details Panel */}
            <div className="flex max-h-[60vh] flex-col justify-between overflow-y-auto p-6 sm:p-8 lg:col-span-5 lg:max-h-[92vh]">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#A67F43]">
                  <span>{product.category_name || "Collection"}</span>
                  {product.sku && (
                    <>
                      <span className="text-[#C8B09C]">•</span>
                      <span className="text-[#8A634D]">{product.sku}</span>
                    </>
                  )}
                </div>

                <h2 className="mt-2 font-serif text-3xl font-medium leading-[1.1] text-[#2D1B12] sm:text-4xl">
                  {product.name}
                </h2>

                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                  <span className="font-serif text-2xl font-medium text-[#3D2519]">
                    {formatPrice(
                      product.price,
                      settings.currency_symbol,
                      settings.currency_code,
                    )}
                  </span>
                  {product.compare_at_price && product.compare_at_price > product.price && (
                    <span className="text-sm text-[#AA8871] line-through">
                      {formatPrice(
                        product.compare_at_price,
                        settings.currency_symbol,
                        settings.currency_code,
                      )}
                    </span>
                  )}
                  <span className="ml-auto rounded-full border border-[#3D2519]/15 bg-[#F3ECE1] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#513324]">
                    {STOCK_STATUS_LABELS[product.stock_status] ?? product.stock_status}
                  </span>
                </div>

                <div className="gold-rule-left my-5" />

                <p className="text-sm leading-relaxed text-[#513324]">
                  {product.description || product.short_description}
                </p>

                <dl className="mt-6 space-y-3 border-t border-[#3D2519]/10 pt-5 text-xs">
                  {product.dimensions && (
                    <div className="flex items-start gap-3">
                      <Ruler className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A67F43]" />
                      <div>
                        <dt className="font-semibold uppercase tracking-[0.14em] text-[#8A634D]">
                          Dimensions
                        </dt>
                        <dd className="mt-0.5 text-[#2D1B12]">{product.dimensions}</dd>
                      </div>
                    </div>
                  )}
                  {product.material && (
                    <div className="flex items-start gap-3">
                      <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A67F43]" />
                      <div>
                        <dt className="font-semibold uppercase tracking-[0.14em] text-[#8A634D]">
                          Materials & Finish
                        </dt>
                        <dd className="mt-0.5 text-[#2D1B12]">
                          {product.material}
                          {product.finish ? ` — ${product.finish}` : ""}
                        </dd>
                      </div>
                    </div>
                  )}
                  {product.lead_time && (
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A67F43]" />
                      <div>
                        <dt className="font-semibold uppercase tracking-[0.14em] text-[#8A634D]">
                          Lead Time
                        </dt>
                        <dd className="mt-0.5 text-[#2D1B12]">{product.lead_time}</dd>
                      </div>
                    </div>
                  )}
                </dl>

                {product.specs.length > 0 && (
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    {product.specs.slice(0, 4).map((spec, idx) => (
                      <div
                        key={`${spec.label}-${idx}`}
                        className="rounded-xl border border-[#3D2519]/10 bg-[#FDFBF8] px-3 py-2.5"
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A634D]">
                          {spec.label}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-[#2D1B12]">
                          {spec.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-7 space-y-2.5 border-t border-[#3D2519]/10 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    onAddToInquiry(product);
                    setJustAdded(true);
                    window.setTimeout(() => setJustAdded(false), 1800);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3D2519] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#FAF6F0] transition hover:bg-[#2D1B12]"
                >
                  {justAdded ? (
                    <>
                      <Check className="h-4 w-4 text-[#E5CEA0]" />
                      Added to Inquiry Shortlist
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 text-[#E5CEA0]" />
                      Add to Inquiry List
                    </>
                  )}
                </button>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Link
                    href={`/products/${product.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-center gap-1.5 rounded-full border border-[#3D2519]/20 bg-[#FDFBF8] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3D2519] transition hover:border-[#C19A5B] hover:text-[#2D1B12]"
                  >
                    Full Details
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  {waUrl ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#C19A5B]/50 bg-[#FDFBF8] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#826230] transition hover:bg-[#F3ECE1]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  ) : (
                    <a
                      href="#contact"
                      onClick={onClose}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#C19A5B]/50 bg-[#FDFBF8] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#826230] transition hover:bg-[#F3ECE1]"
                    >
                      Request Quote
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
