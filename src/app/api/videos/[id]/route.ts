import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail } from "@/lib/api";
import { getDb } from "@/lib/db";
import { isPlayableVideoUrl } from "@/lib/video";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: Context) {
  return adminOnly("PATCH /api/videos/[id]", "Failed to update video", async () => {
    const id = Number((await context.params).id);
    const body = await req.json();
    const url = body.video_url === undefined ? null : String(body.video_url).trim();
    if (url !== null && !isPlayableVideoUrl(url)) {
      return fail("Upload a video or paste a YouTube link.", 400);
    }
    const res = getDb()
      .prepare(
        `UPDATE product_videos SET
          video_url = COALESCE(?, video_url),
          duration = CASE WHEN ? = 1 THEN NULL ELSE duration END,
          is_active = COALESCE(?, is_active)
         WHERE id = ?`
      )
      .run(
        url,
        url === null ? 0 : 1,
        body.is_active === undefined ? null : body.is_active ? 1 : 0,
        id
      );
    if (!Number(res.changes)) return fail("Video not found.", 404);
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: NextRequest, context: Context) {
  return adminOnly("DELETE /api/videos/[id]", "Failed to delete video", async () => {
    getDb()
      .prepare("DELETE FROM product_videos WHERE id = ?")
      .run(Number((await context.params).id));
    return NextResponse.json({ ok: true });
  });
}
