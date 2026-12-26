"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Upload, X } from "lucide-react";
import type { MediaAsset } from "@/lib/types";
import { safeImageUrl } from "@/lib/slug";

const STATIC_GALLERY = [
  "/images/hero-living.jpg",
  "/images/cat-living.jpg",
  "/images/cat-dining.jpg",
  "/images/cat-bedroom.jpg",
  "/images/cat-office.jpg",
  "/images/cat-seating.jpg",
  "/images/cat-decor.jpg",
  "/images/product-sofa.jpg",
  "/images/product-coffee-table.jpg",
  "/images/product-credenza.jpg",
  "/images/product-dining-table.jpg",
  "/images/craft-atelier.jpg",
  "/images/showroom-lookbook.jpg",
];

interface ImagePickerModalProps {
  open: boolean;
  mediaAssets: MediaAsset[];
  onClose: () => void;
  onSelect: (url: string) => void;
  onUploaded: (asset: MediaAsset) => void;
}

export function ImagePickerModal({
  open,
  mediaAssets,
  onClose,
  onSelect,
  onUploaded,
}: ImagePickerModalProps) {
  const [tab, setTab] = useState<"r2" | "atelier">("r2");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function handleFileChange(file: File | null) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("alt_text", file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { asset?: MediaAsset; error?: string };
      if (!res.ok || !data.asset) {
        setError(data.error ?? "Upload failed");
        return;
      }
      onUploaded(data.asset);
      onSelect(data.asset.url);
      onClose();
    } catch {
      setError("Network error during upload");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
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
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#20130C]/60 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#3D2519]/15 bg-[#FAF6F0] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#3D2519]/10 px-6 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#A67F43]">
                  Media Library
                </p>
                <h3 className="font-serif text-2xl font-medium text-[#2D1B12]">
                  Select or Upload Image
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#3D2519]/15 text-[#2D1B12] hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-[#3D2519]/10 bg-[#FDFBF8] px-6 py-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTab("r2")}
                  className={`rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                    tab === "r2"
                      ? "bg-[#3D2519] text-[#FAF6F0]"
                      : "text-[#6D4734] hover:bg-[#F3ECE1]"
                  }`}
                >
                  R2 Uploads ({mediaAssets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("atelier")}
                  className={`rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                    tab === "atelier"
                      ? "bg-[#3D2519] text-[#FAF6F0]"
                      : "text-[#6D4734] hover:bg-[#F3ECE1]"
                  }`}
                >
                  Atelier Library ({STATIC_GALLERY.length})
                </button>
              </div>

              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C19A5B] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#20130C] transition hover:bg-[#D6B67D] disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload to R2
                </button>
              </div>
            </div>

            {error && (
              <div className="mx-6 mt-4 rounded-xl bg-[#FAEAE9] px-4 py-2 text-xs text-[#8A3430]">
                {error}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6">
              {tab === "r2" ? (
                mediaAssets.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#3D2519]/20 bg-[#FDFBF8] py-12 text-center">
                    <Upload className="mx-auto h-7 w-7 text-[#A67F43]" />
                    <p className="mt-3 font-serif text-xl text-[#2D1B12]">
                      No R2 uploads yet
                    </p>
                    <p className="mt-1 text-xs text-[#6D4734]">
                      Click &ldquo;Upload to R2&rdquo; above or choose from the Atelier Library tab.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {mediaAssets.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          onSelect(asset.url);
                          onClose();
                        }}
                        className="group relative aspect-square overflow-hidden rounded-xl border border-[#3D2519]/12 bg-[#F3ECE1] text-left transition hover:border-[#C19A5B]"
                      >
                        <img
                          src={safeImageUrl(asset.url)}
                          alt={asset.alt_text || asset.filename}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-[#20130C]/0 transition group-hover:bg-[#20130C]/35">
                          <span className="flex h-8 w-8 scale-75 items-center justify-center rounded-full bg-[#FAF6F0] text-[#2D1B12] opacity-0 transition group-hover:scale-100 group-hover:opacity-100">
                            <Check className="h-4 w-4" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {STATIC_GALLERY.map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => {
                        onSelect(url);
                        onClose();
                      }}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-[#3D2519]/12 bg-[#F3ECE1] transition hover:border-[#C19A5B]"
                    >
                      <img
                        src={url}
                        alt={url}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-[#20130C]/70 px-2 py-1 text-[10px] text-[#FAF6F0]">
                        {url.split("/").pop()}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
