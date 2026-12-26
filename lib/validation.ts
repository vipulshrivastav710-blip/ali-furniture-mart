import { z } from "zod";

const imageUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine(
    (v) =>
      v === "" ||
      (v.startsWith("/") && !v.startsWith("//")) ||
      /^https?:\/\//i.test(v),
    { message: "Image URL must be a relative path or http(s) URL" },
  );

export const productSpecSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(200),
});

export const stockStatusSchema = z.enum([
  "in_stock",
  "made_to_order",
  "limited",
  "out_of_stock",
]);

export const productCreateSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z.string().trim().max(180).optional(),
  sku: z.string().trim().max(64).default(""),
  category_id: z.number().int().positive().nullable().optional(),
  price: z.number().int().min(0).max(99999999),
  compare_at_price: z.number().int().min(0).max(99999999).nullable().optional(),
  currency: z.string().trim().min(3).max(6).default("INR"),
  short_description: z.string().trim().max(400).default(""),
  description: z.string().trim().max(5000).default(""),
  dimensions: z.string().trim().max(200).default(""),
  material: z.string().trim().max(400).default(""),
  finish: z.string().trim().max(400).default(""),
  lead_time: z.string().trim().max(100).default("4–6 weeks"),
  stock_status: stockStatusSchema.default("made_to_order"),
  badge: z.string().trim().max(40).default(""),
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
  images: z.array(imageUrlSchema.refine((u) => u.length > 0)).max(12).default([]),
  specs: z.array(productSpecSchema).max(20).default([]),
  sort_order: z.number().int().min(0).max(9999).default(0),
});

export const productUpdateSchema = productCreateSchema.partial();

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(400).default(""),
  image_url: imageUrlSchema.default(""),
  sort_order: z.number().int().min(0).max(9999).default(0),
  is_featured: z.boolean().default(true),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const inquiryItemSchema = z.object({
  productId: z.number().int().positive(),
  slug: z.string().trim().min(1).max(180),
  name: z.string().trim().min(1).max(160),
  price: z.number().int().min(0).max(99999999),
  quantity: z.number().int().min(1).max(50).default(1),
  imageUrl: imageUrlSchema.optional(),
});

export const inquiryCreateSchema = z.object({
  inquiry_type: z
    .enum(["consultation", "quote", "product", "contact"])
    .default("consultation"),
  customer_name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.union([z.string().trim().email("Please enter a valid email"), z.literal("")]).default(""),
  phone: z.string().trim().min(7, "Please enter a valid phone number").max(30),
  city: z.string().trim().max(100).default(""),
  message: z.string().trim().max(2500).default(""),
  items: z.array(inquiryItemSchema).max(30).default([]),
});

export const inquiryUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "quoted", "closed"]).optional(),
  admin_notes: z.string().trim().max(2500).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(1, "Enter your password").max(200),
});

export const mediaUpdateSchema = z.object({
  alt_text: z.string().trim().max(300),
});

export const ALLOWED_SETTING_KEYS = [
  "brand_name",
  "brand_tagline",
  "brand_credit",
  "announcement_text",
  "hero_eyebrow",
  "hero_headline",
  "hero_subheadline",
  "hero_primary_cta",
  "hero_secondary_cta",
  "currency_symbol",
  "currency_code",
  "showroom_address",
  "showroom_city",
  "showroom_hours",
  "contact_phone",
  "contact_whatsapp",
  "contact_email",
  "instagram_url",
  "craft_headline",
  "craft_body",
  "craft_years",
  "craft_pieces",
  "craft_warranty",
] as const;

export const settingsUpdateSchema = z.object({
  settings: z.record(z.string(), z.string().trim().max(2000)),
});
