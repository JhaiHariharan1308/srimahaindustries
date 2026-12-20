import type { NextRequest } from "next/server";
import { getDb } from "./db";

/** Attempt counters, kept in the database so every copy of the website shares them. */

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

/** True when the key has already used up its allowance for the current window. */
export function isLimited(key: string, max: number): boolean {
  const row = getDb()
    .prepare("SELECT count FROM rate_limits WHERE key = ? AND reset_at > ?")
    .get(key, Date.now());
  return Number(row?.count ?? 0) >= max;
}

export function recordHit(key: string, windowMs: number): void {
  const now = Date.now();
  const db = getDb();
  db.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").run(now);
  db.prepare(
    `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
     ON CONFLICT(key) DO UPDATE SET count = count + 1`
  ).run(key, now + windowMs);
}

export function clearHits(key: string): void {
  getDb().prepare("DELETE FROM rate_limits WHERE key = ?").run(key);
}
