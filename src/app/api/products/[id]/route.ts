import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail } from "@/lib/api";
import { getDb, transaction } from "@/lib/db";
import { InputError, parseImages, parseProductInput, syncSpecs } from "@/lib/product-input";
import { insertImages } from "../images";

type Context = { params: Promise<{ id: string }> };

/** Updates only the fields that were sent; everything else is left as it is. */
export async function PATCH(req: NextRequest, context: Context) {
  return adminOnly("PATCH /api/products/[id]", "Failed to update product", async () => {
    const id = Number((await context.params).id);
    const body = await req.json();
    const db = getDb();
    const existing = db.prepare("SELECT name, specs_json FROM products WHERE id = ?").get(id);
    if (!existing) return fail("Product not found.", 404);

    const values = parseProductInput(body);
    const images = parseImages(body.images);
    if (
      values.category_id !== undefined &&
      !db.prepare("SELECT id FROM categories WHERE id = ?").get(values.category_id)
    ) {
      throw new InputError("Choose a category.");
    }

    let specs: Record<string, string> = {};
    try {
      specs = JSON.parse(String(existing.specs_json || "{}"));
    } catch {
      // Unreadable specs are rebuilt from the fields below.
    }
    const row = { ...values, specs_json: JSON.stringify(syncSpecs(specs, values)) };
    const set = Object.keys(row).map((c) => `${c} = ?`).join(", ");

    transaction(db, () => {
      db.prepare(`UPDATE products SET ${set}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(
        ...Object.values(row),
        id
      );
      if (images) {
        db.prepare("DELETE FROM product_images WHERE product_id = ?").run(id);
        insertImages(db, id, String(values.name ?? existing.name), images);
      }
    });
    return NextResponse.json({ ok: true });
  });
}

/** A machine that customers have enquired about is hidden instead, so past enquiries stay complete. */
export async function DELETE(_req: NextRequest, context: Context) {
  return adminOnly("DELETE /api/products/[id]", "Failed to delete product", async () => {
    const id = Number((await context.params).id);
    const db = getDb();
    const archived = transaction(db, () => {
      const used = db.prepare("SELECT 1 FROM enquiry_items WHERE product_id = ? LIMIT 1").get(id);
      if (used) {
        db.prepare(
          "UPDATE products SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
        ).run(id);
      } else {
        for (const table of ["product_images", "wishlist", "product_views"]) {
          db.prepare(`DELETE FROM ${table} WHERE product_id = ?`).run(id);
        }
        db.prepare("UPDATE product_videos SET product_id = NULL WHERE product_id = ?").run(id);
        db.prepare("DELETE FROM products WHERE id = ?").run(id);
      }
      return Boolean(used);
    });
    return NextResponse.json({ ok: true, archived });
  });
}
