import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail, handle } from "@/lib/api";
import { getDb, transaction } from "@/lib/db";
import { InputError, parseImages, parseProductInput, slugify, syncSpecs } from "@/lib/product-input";
import { getProducts, PRODUCT_SORTS, type ProductSort } from "@/lib/queries";
import { ensureSeeded } from "@/lib/seed";
import { insertImages } from "./images";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const num = (key: string) => {
    const raw = sp.get(key);
    return raw && Number.isFinite(Number(raw)) ? Number(raw) : undefined;
  };
  const load = async () => {
    const sort = sp.get("sort") as ProductSort;
    const ids = sp.get("ids");
    return NextResponse.json(
      getProducts({
        ids: ids === null ? undefined : ids.split(",").map(Number).filter(Number.isInteger).slice(0, 200),
        category: sp.get("category") || undefined,
        search: sp.get("search") || undefined,
        minPrice: num("minPrice"),
        maxPrice: num("maxPrice"),
        minHp: num("minHp"),
        maxHp: num("maxHp"),
        minCapacity: num("minCapacity"),
        phase: sp.get("phase") || undefined,
        featured: ["1", "true"].includes(sp.get("featured") || "") || undefined,
        sort: PRODUCT_SORTS.includes(sort) ? sort : "popular",
        limit: num("limit") ?? 50,
        offset: num("offset"),
        includeInactive: sp.get("includeInactive") === "1",
      })
    );
  };
  const message = "Failed to load products";
  return sp.get("includeInactive") === "1"
    ? adminOnly("GET /api/products", message, load)
    : handle("GET /api/products", message, load);
}

export async function POST(req: NextRequest) {
  return adminOnly("POST /api/products", "Failed to create product", async () => {
    ensureSeeded();
    const body = await req.json();
    const values = parseProductInput({ in_stock: 1, ...body });
    if (!values.name || !values.model || !values.category_id) {
      return fail("Name, model and category are required.", 400);
    }
    const images = parseImages(body.images) ?? [];
    const db = getDb();
    if (!db.prepare("SELECT id FROM categories WHERE id = ?").get(values.category_id)) {
      throw new InputError("Choose a category.");
    }
    const slug = `${slugify(String(values.name)) || "machine"}-${Date.now().toString(36)}`;
    const row = { ...values, slug, specs_json: JSON.stringify(syncSpecs({}, values)) };
    const columns = Object.keys(row);

    const id = transaction(db, () => {
      const productId = Number(
        db
          .prepare(
            `INSERT INTO products (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`
          )
          .run(...Object.values(row)).lastInsertRowid
      );
      insertImages(db, productId, String(values.name), images);
      return productId;
    });
    return NextResponse.json({ id, slug }, { status: 201 });
  });
}
