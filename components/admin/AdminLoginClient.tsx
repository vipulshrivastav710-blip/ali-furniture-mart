"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/brand/Logo";
import { ATELIER_EASE } from "@/components/public/MotionPrimitives";

interface AdminLoginClientProps {
  brandCredit: string;
}

export function AdminLoginClient({ brandCredit }: AdminLoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Invalid email or password");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach the authentication server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#FAF6F0] lg:grid-cols-12">
      {/* Left Architectural Image Panel */}
      <div className="relative hidden overflow-hidden bg-[#2D1B12] lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:col-span-7">
        <img
          src="/images/showroom-lookbook.jpg"
          alt="Ali Furniture Mart arched ivory gallery"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#20130C]/92 via-[#2D1B12]/48 to-[#20130C]/55"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-block transition hover:opacity-85">
            <BrandLogo variant="light" creditText={brandCredit} />
          </Link>
        </div>

        <div className="relative z-10 max-w-lg text-[#FAF6F0]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#E5CEA0]">
            Atelier Management
          </p>
          <h1 className="mt-3 font-serif text-5xl font-medium leading-[1.05]">
            Furniture That Makes Your House a Home.
          </h1>
          <div className="gold-rule-left my-6 max-w-xs" />
          <p className="text-sm leading-relaxed text-[#E8DCCB]">
            Curate collections, publish bespoke pieces, manage showroom media on Cloudflare R2, and respond to private client inquiries.
          </p>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-6 xl:col-span-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:hidden">
            <BrandLogo compact creditText={brandCredit} />
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[#3D2519]/15 bg-[#FDFBF8] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#3D2519] transition hover:border-[#C19A5B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Storefront
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: ATELIER_EASE }}
          className="mx-auto my-12 w-full max-w-sm"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C19A5B]/35 bg-[#F3ECE1] text-[#A67F43]">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#A67F43]">
            Restricted Access
          </p>
          <h2 className="mt-1 font-serif text-4xl font-medium text-[#2D1B12]">
            Admin Sign In
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#6D4734]">
            Enter your authorized credentials to access the ALI FURNITURE MART dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="afm-label" htmlFor="admin-email">
                Email Address
              </label>
              <div className="group relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A634D] transition-colors group-focus-within:text-[#A67F43]" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@alifurnituremart.com"
                  className="afm-input pl-11 pr-4"
                />
              </div>
            </div>

            <div>
              <label className="afm-label" htmlFor="admin-password">
                Password
              </label>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A634D] transition-colors group-focus-within:text-[#A67F43]" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="afm-input pl-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8A634D] transition-colors hover:bg-[#F3ECE1] hover:text-[#2D1B12]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-[#8A3430]/20 bg-[#FAEAE9] px-3.5 py-2.5 text-xs text-[#8A3430]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#3D2519] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FAF6F0] shadow-[0_12px_28px_-14px_rgba(32,19,12,0.5)] transition hover:bg-[#2D1B12] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Enter Dashboard
            </button>
          </form>
        </motion.div>

        <p className="text-center text-[10px] uppercase tracking-[0.22em] text-[#8A634D] lg:text-left">
          Protected by session encryption & rate limiting
        </p>
      </div>
    </div>
  );
}
