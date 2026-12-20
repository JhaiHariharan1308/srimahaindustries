import { getDb, transaction } from "./db";
import { calculateTotals } from "./format";
import { MAX_QUANTITY } from "./validate";
import type {
  Category,
  CustomerAccount,
  EnquiryItemRecord,
  EnquiryRecord,
  EnquiryStatus,
  Product,
  ProductImage,
  ProductVideo,
} from "./types";

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function parseJsonSafe<T>(val: string | null | undefined, fallback: T): T {
  if (!val) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

function hydrateProduct(row: Record<string, unknown>, images: ProductImage[]): Product {
  return {
    id: Number(row.id),
    category_id: Number(row.category_id),
    category_name: row.category_name ? String(row.category_name) : undefined,
    category_slug: row.category_slug ? String(row.category_slug) : undefined,
    name: String(row.name),
    slug: String(row.slug),
    model: String(row.model),
    description: row.description ? String(row.description) : null,
    motor_spec: row.motor_spec ? String(row.motor_spec) : null,
    motor_hp: row.motor_hp !== null && row.motor_hp !== undefined ? Number(row.motor_hp) : null,
    phase: row.phase ? String(row.phase) : null,
    capacity: row.capacity ? String(row.capacity) : null,
    capacity_numeric:
      row.capacity_numeric !== null && row.capacity_numeric !== undefined
        ? Number(row.capacity_numeric)
        : null,
    weight: row.weight ? String(row.weight) : null,
    dimensions: row.dimensions ? String(row.dimensions) : null,
    chamber_size: row.chamber_size ? String(row.chamber_size) : null,
    jali_size: row.jali_size ? String(row.jali_size) : null,
    hopper_capacity: row.hopper_capacity ? String(row.hopper_capacity) : null,
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    gst_rate: row.gst_rate !== null && row.gst_rate !== undefined ? Number(row.gst_rate) : null,
    gst_included: Number(row.gst_included || 0),
    in_stock: Number(row.in_stock ?? 1),
    is_featured: Number(row.is_featured || 0),
    is_active: Number(row.is_active ?? 1),
    popularity: Number(row.popularity || 0),
    business_types: parseJsonSafe<string[]>(row.business_types as string, []),
    features: parseJsonSafe<string[]>(row.features as string, []),
    specs_json: parseJsonSafe<Record<string, string>>(row.specs_json as string, {}),
    images,
  };
}

export function getCategories(includeInactive = false): Category[] {
  const db = getDb();
  const where = includeInactive ? "" : "WHERE c.is_active = 1";
  const rows = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
       ${where}
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    )
    .all() as unknown as Category[];
  return rows.map((r) => ({ ...r })) as unknown as Category[];
}

export const PRODUCT_SORTS = ["popular", "price_asc", "price_desc", "capacity_desc", "newest"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export interface ProductFilterOptions {
  ids?: number[];
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  minHp?: number;
  maxHp?: number;
  minCapacity?: number;
  phase?: string;
  featured?: boolean;
  sort?: ProductSort;
  limit?: number;
  offset?: number;
  includeInactive?: boolean;
}

export function getProducts(filters: ProductFilterOptions = {}): {
  products: Product[];
  total: number;
} {
  const db = getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (filters.ids) {
    if (filters.ids.length === 0) return { products: [], total: 0 };
    conditions.push(`p.id IN (${filters.ids.map(() => "?").join(",")})`);
    params.push(...filters.ids);
  }
  if (!filters.includeInactive) {
    conditions.push("p.is_active = 1");
  }
  if (filters.category && filters.category !== "all") {
    conditions.push("c.slug = ?");
    params.push(filters.category);
  }
  if (filters.search) {
    // "2 HP" or "2hp" means the motor rating, not any text containing a 2.
    const text = filters.search.toLowerCase().replace(/(\d+(?:\.\d+)?)\s*hp\b/g, (_, hp) => {
      conditions.push("p.motor_hp = ?");
      params.push(Number(hp));
      return " ";
    });
    // Every word must match somewhere; spaces and hyphens are ignored so "irg-8" finds "IRG 8".
    for (const word of text.split(/\s+/).slice(0, 8)) {
      const term = word.replace(/-/g, "").replace(/[\\%_]/g, "\\$&");
      if (!term) continue;
      conditions.push(
        `REPLACE(REPLACE(p.name || '|' || p.model || '|' || COALESCE(p.motor_spec, '') || '|' ||
          COALESCE(p.description, '') || '|' || c.name, ' ', ''), '-', '') LIKE ? ESCAPE '\\'`
      );
      params.push(`%${term}%`);
    }
  }
  if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
    conditions.push("p.price IS NOT NULL AND p.price >= ?");
    params.push(filters.minPrice);
  }
  if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
    conditions.push("p.price IS NOT NULL AND p.price <= ?");
    params.push(filters.maxPrice);
  }
  if (filters.minHp !== undefined && !Number.isNaN(filters.minHp)) {
    conditions.push("p.motor_hp IS NOT NULL AND p.motor_hp >= ?");
    params.push(filters.minHp);
  }
  if (filters.maxHp !== undefined && !Number.isNaN(filters.maxHp)) {
    conditions.push("p.motor_hp IS NOT NULL AND p.motor_hp <= ?");
    params.push(filters.maxHp);
  }
  if (filters.minCapacity !== undefined && !Number.isNaN(filters.minCapacity)) {
    conditions.push("p.capacity_numeric IS NOT NULL AND p.capacity_numeric >= ?");
    params.push(filters.minCapacity);
  }
  if (filters.phase && filters.phase !== "all") {
    conditions.push("LOWER(p.phase) LIKE ?");
    params.push(`%${filters.phase.toLowerCase()}%`);
  }
  if (filters.featured) {
    conditions.push("p.is_featured = 1");
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRow = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereClause}`
    )
    .get(...params) as { total: number };

  let orderBy = "p.popularity DESC, p.id ASC";
  switch (filters.sort) {
    case "price_asc":
      orderBy = "CASE WHEN p.price IS NULL THEN 1 ELSE 0 END ASC, p.price ASC, p.popularity DESC";
      break;
    case "price_desc":
      orderBy = "CASE WHEN p.price IS NULL THEN 1 ELSE 0 END ASC, p.price DESC, p.popularity DESC";
      break;
    case "capacity_desc":
      orderBy = "COALESCE(p.capacity_numeric, 0) DESC, p.popularity DESC";
      break;
    case "newest":
      orderBy = "p.id DESC";
      break;
    default:
      orderBy = "p.is_featured DESC, p.popularity DESC, p.id ASC";
  }

  const limit = clampInt(filters.limit, 1, 500, 100);
  const offset = clampInt(filters.offset, 0, 100000, 0);

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  const ids = rows.map((r) => Number(r.id));
  const allImages = db
    .prepare(
      `SELECT * FROM product_images WHERE product_id IN (${ids.map(() => "?").join(",")})
       ORDER BY is_primary DESC, sort_order ASC, id ASC`
    )
    .all(...ids) as unknown as ProductImage[];

  const imgMap = new Map<number, ProductImage[]>();
  for (const img of allImages) {
    const plainImg = { ...img };
    const arr = imgMap.get(plainImg.product_id) || [];
    arr.push(plainImg);
    imgMap.set(plainImg.product_id, arr);
  }

  return {
    products: rows.map((r) => hydrateProduct(r, imgMap.get(Number(r.id)) || [])),
    total: countRow.total,
  };
}

export function getProductBySlug(slug: string, recordView = false): {
  product: Product;
  related: Product[];
} | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.is_active = 1`
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) return null;

  const productId = Number(row.id);
  if (recordView) {
    db.prepare("INSERT INTO product_views (product_id) VALUES (?)").run(productId);
  }

  const images = (
    db
      .prepare(
        "SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC, id ASC"
      )
      .all(productId) as unknown as ProductImage[]
  ).map((img) => ({ ...img }));

  const videos = (
    db
      .prepare(
        `SELECT * FROM product_videos
         WHERE is_active = 1 AND (product_id = ? OR (product_id IS NULL AND category_slug = ?))
           AND title NOT LIKE '%Official Brand Introduction%'
         ORDER BY product_id DESC, id ASC`
      )
      .all(productId, String(row.category_slug)) as unknown as ProductVideo[]
  ).map((v) => ({ ...v }));

  const product = hydrateProduct(row, images);
  product.videos = videos;

  const { products: related } = getProducts({
    category: String(row.category_slug),
    limit: 5,
  });

  return {
    product,
    related: related.filter((r) => r.id !== productId).slice(0, 4),
  };
}

export function getVideos(includeInactive = false): ProductVideo[] {
  const rows = getDb()
    .prepare(
      `SELECT v.*, p.name as product_name
       FROM product_videos v
       LEFT JOIN products p ON p.id = v.product_id
       ${includeInactive ? "" : "WHERE v.is_active = 1"}
       ORDER BY v.id ASC`
    )
    .all() as unknown as ProductVideo[];
  return rows.map((r) => ({ ...r }));
}

/** Machines in enquiries the team has confirmed or completed. Empty until there are real sales. */
export function getBestSellers(limit = 4): Product[] {
  const rows = getDb()
    .prepare(
      `SELECT ei.product_id as id, SUM(ei.quantity) as qty
       FROM enquiry_items ei
       JOIN enquiries e ON e.id = ei.enquiry_id
       JOIN products p ON p.id = ei.product_id AND p.is_active = 1
       WHERE e.status IN ('Confirmed', 'Completed')
       GROUP BY ei.product_id
       ORDER BY qty DESC
       LIMIT ?`
    )
    .all(limit) as { id: number; qty: number }[];
  const byId = new Map(
    getProducts({ ids: rows.map((r) => r.id) }).products.map((p) => [p.id, p])
  );
  return rows.flatMap((r) => byId.get(r.id) ?? []);
}

export function getSiteSettings(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM site_settings").all() as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

export function updateSiteSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`
  ).run(key, value);
}

/** A problem the customer can fix; the message is safe to show them. */
export class EnquiryError extends Error {}

export function createEnquiry(input: {
  customerName: string;
  mobile: string;
  whatsapp?: string;
  businessName?: string;
  city?: string;
  notes?: string;
  /** The signed-in customer, if any. */
  userId?: number;
  items: Array<{ productId: number; quantity: number }>;
}): { enquiryCode: string; enquiryId: number; subtotal: number | null; gstTotal: number | null } {
  const db = getDb();

  return transaction(db, () => {
    const quantities = new Map<number, number>();
    for (const item of input.items) {
      const qty = clampInt(item.quantity, 1, MAX_QUANTITY, 1);
      quantities.set(
        item.productId,
        Math.min(MAX_QUANTITY, (quantities.get(item.productId) ?? 0) + qty)
      );
    }

    // Prices always come from the database, never from the browser.
    const lines = [...quantities].flatMap(([productId, quantity]) => {
      const p = db
        .prepare(
          "SELECT id, name, model, price, gst_rate FROM products WHERE id = ? AND is_active = 1"
        )
        .get(productId) as
        | { id: number; name: string; model: string; price: number | null; gst_rate: number | null }
        | undefined;
      return p ? [{ ...p, gstRate: p.gst_rate, quantity }] : [];
    });
    if (input.items.length > 0 && lines.length === 0) {
      throw new EnquiryError("The selected machines are no longer available. Please choose again.");
    }

    const totals = calculateTotals(lines);
    const subtotal = totals.hasPriced ? totals.subtotal : null;
    const gstTotal = totals.hasPriced ? totals.gst : null;

    const customerId = Number(
      db
        .prepare(
          `INSERT INTO customers (name, mobile, whatsapp, business_name, city)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(
          input.customerName.trim(),
          input.mobile.trim(),
          (input.whatsapp || input.mobile).trim(),
          input.businessName?.trim() || null,
          input.city?.trim() || null
        ).lastInsertRowid
    );

    const next = (
      db.prepare("SELECT COALESCE(MAX(id), 0) + 1 as n FROM enquiries").get() as { n: number }
    ).n;
    const enquiryCode = `SMI-${new Date().getFullYear()}-${String(next).padStart(4, "0")}`;

    const enquiryId = Number(
      db
        .prepare(
          `INSERT INTO enquiries (enquiry_code, customer_id, status, notes, subtotal, gst_total, user_id)
           VALUES (?, ?, 'New', ?, ?, ?, ?)`
        )
        .run(enquiryCode, customerId, input.notes?.trim() || null, subtotal, gstTotal, input.userId ?? null)
        .lastInsertRowid
    );

    const insertItem = db.prepare(
      `INSERT INTO enquiry_items (enquiry_id, product_id, product_name, model, quantity, unit_price, gst_rate)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const l of lines) {
      insertItem.run(enquiryId, l.id, l.name, l.model, l.quantity, l.price, l.gstRate);
    }

    return { enquiryCode, enquiryId, subtotal, gstTotal };
  });
}

/** A customer's own enquiries. Staff notes are left out. */
export function getUserEnquiries(userId: number): EnquiryRecord[] {
  return readEnquiries("WHERE e.user_id = ?", [userId]).map((e) => ({ ...e, admin_notes: null }));
}

export function getCustomerAccounts(): CustomerAccount[] {
  return getDb()
    .prepare(
      `SELECT u.id, u.name, u.mobile, u.business_name, u.city, u.created_at, COUNT(e.id) AS enquiries
       FROM users u LEFT JOIN enquiries e ON e.user_id = u.id
       GROUP BY u.id ORDER BY u.id DESC`
    )
    .all()
    .map((r) => ({ ...r })) as unknown as CustomerAccount[];
}

export function getEnquiries(status?: string): EnquiryRecord[] {
  return status && status !== "all"
    ? readEnquiries("WHERE e.status = ?", [status])
    : readEnquiries("", []);
}

function readEnquiries(where: string, params: Array<string | number>): EnquiryRecord[] {
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT e.*, c.name as customer_name, c.mobile, c.whatsapp, c.business_name, c.city
       FROM enquiries e
       JOIN customers c ON c.id = e.customer_id
       ${where}
       ORDER BY e.id DESC`
    )
    .all(...params) as Record<string, unknown>[];

  const items = db
    .prepare(
      `SELECT i.* FROM enquiry_items i JOIN enquiries e ON e.id = i.enquiry_id ${where} ORDER BY i.id`
    )
    .all(...params) as unknown as EnquiryItemRecord[];
  const itemMap = new Map<number, EnquiryItemRecord[]>();
  for (const it of items) {
    const list = itemMap.get(it.enquiry_id) || [];
    list.push({ ...it });
    itemMap.set(it.enquiry_id, list);
  }

  return rows.map((r) => ({
    id: Number(r.id),
    enquiry_code: String(r.enquiry_code),
    customer_id: Number(r.customer_id),
    customer_name: String(r.customer_name),
    mobile: String(r.mobile),
    whatsapp: r.whatsapp ? String(r.whatsapp) : null,
    business_name: r.business_name ? String(r.business_name) : null,
    city: r.city ? String(r.city) : null,
    status: String(r.status) as EnquiryStatus,
    notes: r.notes ? String(r.notes) : null,
    subtotal: r.subtotal !== null ? Number(r.subtotal) : null,
    gst_total: r.gst_total !== null ? Number(r.gst_total) : null,
    admin_notes: r.admin_notes ? String(r.admin_notes) : null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    items: itemMap.get(Number(r.id)) || [],
  }));
}

export function updateEnquiryStatus(
  id: number,
  status: EnquiryStatus,
  adminNotes?: string
): boolean {
  const db = getDb();
  const res = db.prepare(
    `UPDATE enquiries
     SET status = ?, admin_notes = COALESCE(?, admin_notes), updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(status, adminNotes ?? null, id);
  return Number(res.changes) > 0;
}

export function getAdminAnalytics() {
  const db = getDb();

  const totalEnquiries = (
    db.prepare("SELECT COUNT(*) as c FROM enquiries").get() as { c: number }
  ).c;
  const totalProducts = (
    db.prepare("SELECT COUNT(*) as c FROM products WHERE is_active = 1").get() as { c: number }
  ).c;
  const newEnquiries = (
    db.prepare("SELECT COUNT(*) as c FROM enquiries WHERE status = 'New'").get() as { c: number }
  ).c;

  const mostViewed = db
    .prepare(
      `SELECT p.id, p.name, p.model, COUNT(v.id) as views
       FROM products p
       LEFT JOIN product_views v ON v.product_id = p.id
       WHERE p.is_active = 1
       GROUP BY p.id
       ORDER BY views DESC, p.popularity DESC
       LIMIT 5`
    )
    .all() as { id: number; name: string; model: string; views: number }[];

  const mostEnquired = db
    .prepare(
      `SELECT p.id, p.name, p.model, COALESCE(SUM(ei.quantity), 0) as total_qty, COUNT(ei.id) as enquiry_count
       FROM products p
       LEFT JOIN enquiry_items ei ON ei.product_id = p.id
       WHERE p.is_active = 1
       GROUP BY p.id
       ORDER BY enquiry_count DESC, total_qty DESC
       LIMIT 5`
    )
    .all() as { id: number; name: string; model: string; total_qty: number; enquiry_count: number }[];

  const categoryWise = db
    .prepare(
      `SELECT c.name as category_name, COUNT(ei.id) as enquiry_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN enquiry_items ei ON ei.product_id = p.id
       GROUP BY c.id
       ORDER BY enquiry_count DESC`
    )
    .all() as { category_name: string; enquiry_count: number }[];

  const monthlyTrends = db
    .prepare(
      `SELECT strftime('%Y-%m', created_at, '+330 minutes') as month, COUNT(*) as count
       FROM enquiries
       GROUP BY strftime('%Y-%m', created_at, '+330 minutes')
       ORDER BY month DESC
       LIMIT 12`
    )
    .all() as { month: string; count: number }[];
  monthlyTrends.reverse();

  return {
    totalEnquiries,
    totalProducts,
    newEnquiries,
    mostViewed,
    mostEnquired,
    categoryWise,
    monthlyTrends,
  };
}
