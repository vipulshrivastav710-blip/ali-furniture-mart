"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import type { InquiryItem, StoreSettings } from "@/lib/types";
import { formatPrice, safeImageUrl } from "@/lib/slug";
import { ATELIER_EASE } from "./MotionPrimitives";

interface InquiryDrawerProps {
  open: boolean;
  items: InquiryItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: number, delta: number) => void;
  onRemove: (productId: number) => void;
  onClear: () => void;
}

export function InquiryDrawer({
  open,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}: InquiryDrawerProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const estimatedTotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiry_type: items.length > 0 ? "quote" : "consultation",
          customer_name: name,
          phone,
          email,
          city,
          message,
          items,
        }),
      });
      const data = (await res.json()) as { id?: number; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to submit request.");
        return;
      }
      setSubmittedId(data.id ?? 1);
      onClear();
      setName("");
      setPhone("");
      setEmail("");
      setCity("");
      setMessage("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-[#20130C]/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Inquiry Shortlist"
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.4, ease: ATELIER_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-[#3D2519]/15 bg-[#FAF6F0] shadow-[0_0_80px_-20px_rgba(32,19,12,0.5)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#3D2519]/10 px-6 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#A67F43]">
                  Private Consultation
                </p>
                <h2 className="mt-0.5 font-serif text-2xl font-medium text-[#2D1B12]">
                  Your Inquiry Shortlist
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  onClose();
                }}
                aria-label="Close shortlist"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#3D2519]/15 text-[#2D1B12] transition hover:border-[#C19A5B] hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {submittedId ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#C19A5B]/40 bg-[#F3ECE1] text-[#A67F43]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-5 font-serif text-3xl font-medium text-[#2D1B12]">
                    Request Received
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#6D4734]">
                    Reference #{submittedId}. Our atelier team will prepare your tailored quote and wood finish guidance shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedId(null);
                      onClose();
                    }}
                    className="mt-7 rounded-full border border-[#3D2519]/25 px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#3D2519] transition hover:bg-[#3D2519] hover:text-[#FAF6F0]"
                  >
                    Return to Showroom
                  </button>
                </div>
              ) : (
                <>
                  {items.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#3D2519]/20 bg-[#F3ECE1]/50 px-5 py-8 text-center">
                      <ShoppingBag className="mx-auto h-7 w-7 text-[#A67F43]" />
                      <p className="mt-3 font-serif text-xl text-[#2D1B12]">
                        Your shortlist is empty
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#6D4734]">
                        Save pieces from our collection to request a bundled quote, or send a bespoke consultation inquiry below.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {items.map((item) => (
                        <div
                          key={item.productId}
                          className="flex gap-3 rounded-xl border border-[#3D2519]/10 bg-[#FDFBF8] p-3"
                        >
                          <img
                            src={safeImageUrl(item.imageUrl)}
                            alt={item.name}
                            className="h-20 w-20 shrink-0 rounded-lg object-cover"
                          />
                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="truncate font-serif text-base font-medium text-[#2D1B12]">
                                {item.name}
                              </h3>
                              <button
                                type="button"
                                onClick={() => onRemove(item.productId)}
                                aria-label={`Remove ${item.name}`}
                                className="text-[#AA8871] transition hover:text-[#8A3430]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between pt-2">
                              <span className="text-xs font-medium text-[#513324]">
                                {formatPrice(
                                  item.price * item.quantity,
                                  settings.currency_symbol,
                                  settings.currency_code,
                                )}
                              </span>
                              <div className="inline-flex items-center gap-2 rounded-full border border-[#3D2519]/15 bg-[#FAF6F0] px-2 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.productId, -1)}
                                  aria-label="Decrease quantity"
                                  className="p-0.5 text-[#513324] hover:text-[#2D1B12]"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-4 text-center text-xs font-semibold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.productId, 1)}
                                  aria-label="Increase quantity"
                                  className="p-0.5 text-[#513324] hover:text-[#2D1B12]"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}

                      <div className="flex items-baseline justify-between border-t border-[#3D2519]/10 pt-3 text-sm">
                        <span className="text-xs uppercase tracking-[0.18em] text-[#8A634D]">
                          Estimated Value
                        </span>
                        <span className="font-serif text-xl font-medium text-[#2D1B12]">
                          {formatPrice(
                            estimatedTotal,
                            settings.currency_symbol,
                            settings.currency_code,
                          )}
                        </span>
                      </div>
                    </div>
                  )}

                  <form id="drawer-inquiry-form" onSubmit={handleSubmit} className="mt-6 space-y-3.5">
                    <div className="gold-rule-left mb-4" />
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6D4734]">
                      Request Custom Quote
                    </p>
                    <div>
                      <label className="afm-label" htmlFor="drawer-name">
                        Full Name *
                      </label>
                      <input
                        id="drawer-name"
                        required
                        className="afm-input"
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="afm-label" htmlFor="drawer-phone">
                          Phone / WhatsApp *
                        </label>
                        <input
                          id="drawer-phone"
                          required
                          className="afm-input"
                          placeholder="+91 ..."
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="afm-label" htmlFor="drawer-city">
                          City
                        </label>
                        <input
                          id="drawer-city"
                          className="afm-input"
                          placeholder="Your city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="afm-label" htmlFor="drawer-email">
                        Email
                      </label>
                      <input
                        id="drawer-email"
                        type="email"
                        className="afm-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="afm-label" htmlFor="drawer-message">
                        Dimensions / Finish Notes
                      </label>
                      <textarea
                        id="drawer-message"
                        rows={3}
                        className="afm-input resize-none"
                        placeholder="Share preferred wood stain, room dimensions, or delivery timeline..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                      />
                    </div>
                    {error && (
                      <p className="rounded-xl border border-[#8A3430]/20 bg-[#FAEAE9] px-3.5 py-2 text-xs text-[#8A3430]">
                        {error}
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>

            {!submittedId && (
              <div className="border-t border-[#3D2519]/10 bg-[#FDFBF8] px-6 py-4">
                <button
                  type="submit"
                  form="drawer-inquiry-form"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#3D2519] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FAF6F0] transition hover:bg-[#2D1B12] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send Bespoke Inquiry
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
