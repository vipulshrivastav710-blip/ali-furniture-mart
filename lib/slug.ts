export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatPrice(amount: number, currencySymbol = "₹", currencyCode = "INR"): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Price on Request";
  }
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  return `${currencySymbol}${Math.round(amount).toLocaleString(locale)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function safeImageUrl(url: string | undefined | null): string {
  if (!url) return "/images/product-sofa.jpg";
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return "/images/product-sofa.jpg";
  }
  return "/images/product-sofa.jpg";
}

export function safeExternalUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function buildWhatsAppUrl(phoneRaw: string, message: string): string | null {
  const digits = phoneRaw.replace(/[^\d]/g, "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const STOCK_STATUS_LABELS: Record<string, string> = {
  in_stock: "Ready to Ship",
  made_to_order: "Made to Order",
  limited: "Limited Edition",
  out_of_stock: "Sold Out",
};

export const INQUIRY_STATUS_LABELS: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  quoted: "Quoted",
  closed: "Closed",
};

export const INQUIRY_TYPE_LABELS: Record<string, string> = {
  consultation: "Showroom Consultation",
  quote: "Custom Quote",
  product: "Product Inquiry",
  contact: "General Inquiry",
};
