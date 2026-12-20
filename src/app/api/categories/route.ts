import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail, handle } from "@/lib/api";
import { getDb } from "@/lib/db";
import { slugify } from "@/lib/product-input";
import { getCategories } from "@/lib/queries";
import { isOwnFile } from "@/lib/site";

export async function GET(req: NextRequest) {
  const all = req.nextUrl.searchParams.get("includeInactive") === "1";
  const load = async () => NextResponse.json({ categories: getCategories(all) });
  return (all ? adminOnly : handle)("GET /api/categories", "Failed to load categories", load);
}

export async function POST(req: NextRequest) {
  return adminOnly("POST /api/categories", "Failed to create category", async () => {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const slug = slugify(name);
    if (!slug) return fail("Category name is required.", 400);
    if (body.image_url && !isOwnFile(String(body.image_url))) {
      return fail("The photo is not valid.", 400);
    }
    const db = getDb();
    if (db.prepare("SELECT 1 FROM categories WHERE slug = ?").get(slug)) {
      return fail("A category with this name already exists.", 409);
    }
    const res = db
      .prepare(
        "INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, 99, 1)"
      )
      .run(name, slug, String(body.description || "").trim() || null, body.image_url || null);
    return NextResponse.json({ id: Number(res.lastInsertRowid), slug }, { status: 201 });
  });
}
