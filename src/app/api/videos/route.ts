import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail, handle } from "@/lib/api";
import { getDb } from "@/lib/db";
import { getVideos } from "@/lib/queries";
import { isPlayableVideoUrl } from "@/lib/video";

export async function GET(req: NextRequest) {
  const all = req.nextUrl.searchParams.get("includeInactive") === "1";
  const load = async () => NextResponse.json({ videos: getVideos(all) });
  return (all ? adminOnly : handle)("GET /api/videos", "Failed to load videos", load);
}

export async function POST(req: NextRequest) {
  return adminOnly("POST /api/videos", "Failed to add video", async () => {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const url = String(body.video_url || "").trim();
    if (!title) return fail("Enter a video title.", 400);
    if (!isPlayableVideoUrl(url)) {
      return fail("Upload a video or paste a YouTube link.", 400);
    }
    const res = getDb()
      .prepare(
        `INSERT INTO product_videos (product_id, category_slug, title, video_type, video_url, thumbnail_url, description, duration)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        body.product_id ? Number(body.product_id) : null,
        body.category_slug || null,
        title,
        body.video_type || "Product Demonstration",
        url,
        body.thumbnail_url || null,
        body.description || null,
        body.duration || null
      );
    return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
  });
}
