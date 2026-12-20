import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail } from "@/lib/api";
import { getDb } from "@/lib/db";
import { isOwnFile } from "@/lib/site";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: Context) {
  return adminOnly("PATCH /api/categories/[id]", "Failed to update category", async () => {
    const id = Number((await context.params).id);
    const body = await req.json();
    const name = body.name === undefined ? null : String(body.name).trim();
    if (name === "") return fail("Category name is required.", 400);
    if (body.image_url && !isOwnFile(String(body.image_url))) {
      return fail("The photo is not valid.", 400);
    }
    const res = getDb()
      .prepare(
        `UPDATE categories SET
          name = COALESCE(?, name),
          description = COALESCE(?, description),
          image_url = COALESCE(?, image_url),
          is_active = COALESCE(?, is_active)
         WHERE id = ?`
      )
      .run(
        name,
        body.description === undefined ? null : String(body.description).trim(),
        body.image_url || null,
        body.is_active === undefined ? null : body.is_active ? 1 : 0,
        id
      );
    if (!Number(res.changes)) return fail("Category not found.", 404);
    return NextResponse.json({ ok: true });
  });
}
