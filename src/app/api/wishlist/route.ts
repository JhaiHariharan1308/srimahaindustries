import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { CATALOGUE_ONLY } from "@/lib/site";

const WISHLIST_COOKIE = "srimaha_sid";
const ID_COOKIE = "srimaha_wishlist";

/** Without a permanent database the saved machines are kept in the visitor's own cookie. */
async function cookieWishlist(toggleId?: number) {
  const db = getDb();
  const exists = (id: number) =>
    Boolean(db.prepare("SELECT 1 FROM products WHERE id = ? AND is_active = 1").get(id));
  const saved = ((await cookies()).get(ID_COOKIE)?.value ?? "")
    .split(".")
    .slice(0, 200)
    .map(Number)
    .filter((id) => Number.isInteger(id) && exists(id));
  if (toggleId === undefined) return NextResponse.json({ productIds: saved });
  if (!exists(toggleId)) {
    return NextResponse.json({ error: "This machine is no longer available." }, { status: 404 });
  }
  const added = !saved.includes(toggleId);
  const productIds = added ? [...saved, toggleId] : saved.filter((id) => id !== toggleId);
  const res = NextResponse.json({ added, productIds });
  res.cookies.set(ID_COOKIE, productIds.join("."), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  return res;
}

async function getOrCreateSessionId(): Promise<{ sid: string; isNew: boolean }> {
  const store = await cookies();
  const existing = store.get(WISHLIST_COOKIE)?.value;
  if (existing) return { sid: existing, isNew: false };
  return { sid: crypto.randomUUID(), isNew: true };
}

export async function GET() {
  try {
    ensureSeeded();
    if (CATALOGUE_ONLY) return await cookieWishlist();
    const { sid, isNew } = await getOrCreateSessionId();
    const db = getDb();
    const rows = db
      .prepare("SELECT w.product_id FROM wishlist w JOIN products p ON p.id = w.product_id AND p.is_active = 1 WHERE w.session_id = ?")
      .all(sid) as { product_id: number }[];
    const res = NextResponse.json({ productIds: rows.map((r) => r.product_id) });
    if (isNew) {
      res.cookies.set(WISHLIST_COOKIE, sid, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 90,
      });
    }
    return res;
  } catch (err) {
    console.error("GET /api/wishlist error:", err);
    return NextResponse.json({ productIds: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const { productId } = await req.json();
    if (CATALOGUE_ONLY) return await cookieWishlist(Number(productId) || 0);
    const { sid } = await getOrCreateSessionId();
    const db = getDb();
    if (!db.prepare("SELECT 1 FROM products WHERE id = ?").get(Number(productId) || 0)) {
      return NextResponse.json({ error: "This machine is no longer available." }, { status: 404 });
    }
    const exists = db
      .prepare("SELECT id FROM wishlist WHERE session_id = ? AND product_id = ?")
      .get(sid, Number(productId));

    let added = false;
    if (exists) {
      db.prepare("DELETE FROM wishlist WHERE session_id = ? AND product_id = ?").run(
        sid,
        Number(productId)
      );
    } else {
      db.prepare("INSERT OR IGNORE INTO wishlist (session_id, product_id) VALUES (?, ?)").run(
        sid,
        Number(productId)
      );
      added = true;
    }

    const rows = db
      .prepare("SELECT w.product_id FROM wishlist w JOIN products p ON p.id = w.product_id AND p.is_active = 1 WHERE w.session_id = ?")
      .all(sid) as { product_id: number }[];

    const res = NextResponse.json({
      added,
      productIds: rows.map((r) => r.product_id),
    });
    res.cookies.set(WISHLIST_COOKIE, sid, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });
    return res;
  } catch (err) {
    console.error("POST /api/wishlist error:", err);
    return NextResponse.json({ error: "Failed to update wishlist" }, { status: 500 });
  }
}
