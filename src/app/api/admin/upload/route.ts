import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { adminOnly, fail } from "@/lib/api";
import { ONLINE_DB_URL, UPLOAD_DIR } from "@/lib/db";
import { BLOB_UPLOADS } from "@/lib/site";
import { blobUpload } from "./blob";

const MB = 1024 * 1024;
const MAX_IMAGE = 10 * MB;
const MAX_VIDEO = 100 * MB;

/** Identifies the file from its contents; the name and type sent by the browser are not trusted. */
function detect(b: Buffer): { ext: string; video: boolean } | null {
  const ascii = (from: number, to: number) => b.subarray(from, to).toString("latin1");
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", video: false };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", video: false };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", video: false };
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (brand === "avif") return { ext: "avif", video: false };
    if (/^(isom|iso\d|mp4\d|avc1|M4V |MSNV|dash)$/.test(brand)) return { ext: "mp4", video: true };
    return null;
  }
  if (b.readUInt32BE(0) === 0x1a45dfa3) return { ext: "webm", video: true };
  return null;
}

export async function POST(req: NextRequest) {
  return adminOnly("POST /api/admin/upload", "Upload failed", async () => {
    if (BLOB_UPLOADS) return blobUpload(req);
    if (ONLINE_DB_URL) {
      return fail("Photo storage is not connected. Add Vercel Blob in the hosting settings.", 503);
    }
    if (Number(req.headers.get("content-length") || 0) > MAX_VIDEO + MB) {
      return fail("The file is too large. The limit is 100 MB for videos.", 413);
    }
    const file = (await req.formData()).get("file");
    if (!(file instanceof File) || file.size < 16) return fail("Choose a file to upload.", 400);

    const buffer = Buffer.from(await file.arrayBuffer());
    const type = detect(buffer);
    if (!type) return fail("Use a JPG, PNG, WebP or AVIF photo, or an MP4 or WebM video.", 415);
    if (buffer.length > (type.video ? MAX_VIDEO : MAX_IMAGE)) {
      return fail(`The file is too large. The limit is ${type.video ? 100 : 10} MB.`, 413);
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${crypto.randomUUID()}.${type.ext}`;
    await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
    return NextResponse.json({ url: `/uploads/${name}`, video: type.video }, { status: 201 });
  });
}
