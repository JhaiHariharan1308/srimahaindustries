import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "video/mp4", "video/webm"];

/**
 * Lets an admin's browser send one file straight to Vercel Blob, because Vercel refuses
 * requests over 4.5 MB. The storage enforces the type and size given here.
 */
export async function blobUpload(req: NextRequest) {
  const body = (await req.json()) as HandleUploadBody;
  if (body.type !== "blob.generate-client-token") return fail("Not supported.", 400);
  const result = await handleUpload({
    request: req,
    body,
    onBeforeGenerateToken: async (pathname) => ({
      allowedContentTypes: TYPES,
      maximumSizeInBytes: (/\.(mp4|webm)$/i.test(pathname) ? 100 : 10) * 1024 * 1024,
      addRandomSuffix: true,
    }),
  });
  return NextResponse.json(result);
}
