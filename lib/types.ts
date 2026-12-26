export type StockStatus = "in_stock" | "made_to_order" | "limited" | "out_of_stock";

export type InquiryType = "consultation" | "quote" | "product" | "contact";

export type InquiryStatus = "new" | "contacted" | "quoted" | "closed";

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_featured: number;
  created_at: string;
  updated_at: string;
  product_count?: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  sku: string;
  category_id: number | null;
  category_name?: string;
  category_slug?: string;
  price: number;
  compare_at_price: number | null;
  currency: string;
  short_description: string;
  description: string;
  dimensions: string;
  material: string;
  finish: string;
  lead_time: string;
  stock_status: StockStatus;
  badge: string;
  is_featured: number;
  is_published: number;
  images: string[];
  specs: ProductSpec[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface InquiryItem {
  productId: number;
  slug: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

export interface Inquiry {
  id: number;
  inquiry_type: InquiryType;
  customer_name: string;
  email: string;
  phone: string;
  city: string;
  message: string;
  items: InquiryItem[];
  status: InquiryStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  id: number;
  r2_key: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  alt_text: string;
  folder: string;
  url: string;
  created_at: string;
}

export interface StoreSettings {
  brand_name: string;
  brand_tagline: string;
  brand_credit: string;
  announcement_text: string;
  hero_eyebrow: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  currency_symbol: string;
  currency_code: string;
  showroom_address: string;
  showroom_city: string;
  showroom_hours: string;
  contact_phone: string;
  contact_whatsapp: string;
  contact_email: string;
  instagram_url: string;
  craft_headline: string;
  craft_body: string;
  craft_years: string;
  craft_pieces: string;
  craft_warranty: string;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: "owner" | "editor";
  last_login_at: string | null;
}

export interface AdminStats {
  totalProducts: number;
  publishedProducts: number;
  featuredProducts: number;
  totalCategories: number;
  totalInquiries: number;
  newInquiries: number;
  totalMedia: number;
  stockBreakdown: Record<StockStatus, number>;
  recentInquiries: Inquiry[];
}
