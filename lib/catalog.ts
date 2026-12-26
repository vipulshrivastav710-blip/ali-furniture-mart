import type {
  AdminStats,
  Category,
  Inquiry,
  InquiryItem,
  MediaAsset,
  Product,
  ProductSpec,
  StockStatus,
  StoreSettings,
} from "./types";
import { DEFAULT_SETTINGS, FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from "./default-data";
import { getOptionalDb, requireDb } from "./env";
import { logEvent } from "./log";

interface RawProductRow {
  id: number;
  slug: string;
  name: string;
  sku: string;
  category_id: number | null;
  category_name?: string | null;
  category_slug?: string | null;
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
  images_json: string;
  specs_json: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface RawInquiryRow {
  id: number;
  inquiry_type: Inquiry["inquiry_type"];
  customer_name: string;
  email: string;
  phone: string;
  city: string;
  message: string;
  items_json: string;
  status: Inquiry["status"];
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function mapProductRow(row: RawProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    sku: row.sku,
    category_id: row.category_id,
    category_name: row.category_name ?? undefined,
    category_slug: row.category_slug ?? undefined,
    price: row.price,
    compare_at_price: row.compare_at_price,
    currency: row.currency,
    short_description: row.short_description,
    description: row.description,
    dimensions: row.dimensions,
    material: row.material,
    finish: row.finish,
    lead_time: row.lead_time,
    stock_status: row.stock_status,
    badge: row.badge,
    is_featured: row.is_featured,
    is_published: row.is_published,
    images: safeJsonParse<string[]>(row.images_json, []),
    specs: safeJsonParse<ProductSpec[]>(row.specs_json, []),
    sort_order: row.sort_order,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function mapInquiryRow(row: RawInquiryRow): Inquiry {
  return {
    id: row.id,
    inquiry_type: row.inquiry_type,
    customer_name: row.customer_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    message: row.message,
    items: safeJsonParse<InquiryItem[]>(row.items_json, []),
    status: row.status,
    admin_notes: row.admin_notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  const db = getOptionalDb();
  if (!db) return { ...DEFAULT_SETTINGS };
  try {
    const { results } = await db
      .prepare(`SELECT key, value FROM store_settings`)
      .all<{ key: string; value: string }>();
    const merged: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const row of results) {
      if (row.key in merged) {
        merged[row.key] = row.value;
      }
    }
    return merged as unknown as StoreSettings;
  } catch (error) {
    logEvent("warn", "store_settings fallback used", {
      error: error instanceof Error ? error.message : String(error),
    });
    return { ...DEFAULT_SETTINGS };
  }
}

export async function getCategories(includeEmpty = true): Promise<Category[]> {
  const db = getOptionalDb();
  if (!db) return FALLBACK_CATEGORIES;
  try {
    const { results } = await db
      .prepare(
        `SELECT c.*,
                COUNT(CASE WHEN p.is_published = 1 THEN p.id END) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.name ASC`,
      )
      .all<Category>();
    return includeEmpty
      ? results
      : results.filter((c) => (c.product_count ?? 0) > 0);
  } catch (error) {
    logEvent("warn", "categories fallback used", {
      error: error instanceof Error ? error.message : String(error),
    });
    return FALLBACK_CATEGORIES;
  }
}

export interface ProductQueryOptions {
  categorySlug?: string;
  search?: string;
  featuredOnly?: boolean;
  includeUnpublished?: boolean;
}

export async function getProducts(options: ProductQueryOptions = {}): Promise<Product[]> {
  const db = getOptionalDb();
  if (!db) return FALLBACK_PRODUCTS;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (!options.includeUnpublished) {
    conditions.push("p.is_published = 1");
  }
  if (options.featuredOnly) {
    conditions.push("p.is_featured = 1");
  }
  if (options.categorySlug && options.categorySlug !== "all") {
    conditions.push("c.slug = ?");
    params.push(options.categorySlug);
  }
  if (options.search && options.search.trim().length > 0) {
    const pattern = `%${options.search.trim()}%`;
    conditions.push("(p.name LIKE ? OR p.short_description LIKE ? OR p.material LIKE ? OR p.sku LIKE ?)");
    params.push(pattern, pattern, pattern, pattern);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `SELECT p.*, c.name AS category_name, c.slug AS category_slug
               FROM products p
               LEFT JOIN categories c ON c.id = p.category_id
               ${where}
               ORDER BY p.is_featured DESC, p.sort_order ASC, p.created_at DESC`;

  try {
    const stmt = db.prepare(sql);
    const { results } = await (params.length > 0
      ? stmt.bind(...params)
      : stmt
    ).all<RawProductRow>();
    return results.map(mapProductRow);
  } catch (error) {
    logEvent("warn", "products fallback used", {
      error: error instanceof Error ? error.message : String(error),
    });
    return FALLBACK_PRODUCTS;
  }
}

export async function getProductBySlug(
  slug: string,
  includeUnpublished = false,
): Promise<Product | null> {
  const db = getOptionalDb();
  if (!db) {
    return FALLBACK_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
  try {
    const clause = includeUnpublished ? "" : "AND p.is_published = 1";
    const row = await db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ? ${clause}
         LIMIT 1`,
      )
      .bind(slug)
      .first<RawProductRow>();
    return row ? mapProductRow(row) : null;
  } catch (error) {
    logEvent("error", "getProductBySlug failed", {
      slug,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export async function getProductById(id: number): Promise<Product | null> {
  const db = requireDb();
  const row = await db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?
       LIMIT 1`,
    )
    .bind(id)
    .first<RawProductRow>();
  return row ? mapProductRow(row) : null;
}

export async function getAdminStats(): Promise<AdminStats> {
  const db = requireDb();
  const [productAgg, catAgg, inqAgg, mediaAgg, stockRows, recentInqRows] =
    await Promise.all([
      db
        .prepare(
          `SELECT
             COUNT(*) AS total,
             SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published,
             SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) AS featured
           FROM products`,
        )
        .first<{ total: number; published: number | null; featured: number | null }>(),
      db.prepare(`SELECT COUNT(*) AS total FROM categories`).first<{ total: number }>(),
      db
        .prepare(
          `SELECT
             COUNT(*) AS total,
             SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS new_count
           FROM inquiries`,
        )
        .first<{ total: number; new_count: number | null }>(),
      db.prepare(`SELECT COUNT(*) AS total FROM media_assets`).first<{ total: number }>(),
      db
        .prepare(
          `SELECT stock_status, COUNT(*) AS count FROM products GROUP BY stock_status`,
        )
        .all<{ stock_status: StockStatus; count: number }>(),
      db
        .prepare(
          `SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 6`,
        )
        .all<RawInquiryRow>(),
    ]);

  const stockBreakdown: Record<StockStatus, number> = {
    in_stock: 0,
    made_to_order: 0,
    limited: 0,
    out_of_stock: 0,
  };
  for (const row of stockRows.results) {
    stockBreakdown[row.stock_status] = Number(row.count ?? 0);
  }

  return {
    totalProducts: Number(productAgg?.total ?? 0),
    publishedProducts: Number(productAgg?.published ?? 0),
    featuredProducts: Number(productAgg?.featured ?? 0),
    totalCategories: Number(catAgg?.total ?? 0),
    totalInquiries: Number(inqAgg?.total ?? 0),
    newInquiries: Number(inqAgg?.new_count ?? 0),
    totalMedia: Number(mediaAgg?.total ?? 0),
    stockBreakdown,
    recentInquiries: recentInqRows.results.map(mapInquiryRow),
  };
}

export async function getInquiries(status?: string): Promise<Inquiry[]> {
  const db = requireDb();
  const hasFilter =
    status && ["new", "contacted", "quoted", "closed"].includes(status);
  const { results } = await (hasFilter
    ? db
        .prepare(`SELECT * FROM inquiries WHERE status = ? ORDER BY created_at DESC`)
        .bind(status)
    : db.prepare(`SELECT * FROM inquiries ORDER BY created_at DESC`)
  ).all<RawInquiryRow>();
  return results.map(mapInquiryRow);
}

export async function getMediaAssets(): Promise<MediaAsset[]> {
  const db = requireDb();
  const { results } = await db
    .prepare(`SELECT * FROM media_assets ORDER BY created_at DESC`)
    .all<MediaAsset>();
  return results;
}
