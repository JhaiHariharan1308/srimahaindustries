import { BLOB_UPLOADS } from "@/lib/site";

/** Calls an admin API and throws an Error with a readable message when it fails. */
export async function request<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      ...(body instanceof FormData
        ? { body }
        : body !== undefined && {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}

export async function upload(file: File): Promise<{ url: string; video: boolean }> {
  if (BLOB_UPLOADS) {
    const { upload: send } = await import("@vercel/blob/client");
    const ext = file.name.match(/\.(jpe?g|png|webp|avif|mp4|webm)$/i)?.[1].toLowerCase();
    if (!ext) throw new Error("Use a JPG, PNG, WebP or AVIF photo, or an MP4 or WebM video.");
    const blob = await send(`machines/file.${ext}`, file, {
      access: "public",
      handleUploadUrl: "/api/admin/upload",
      contentType: file.type,
      multipart: file.size > 20 * 1024 * 1024,
    });
    return { url: blob.url, video: /^(mp4|webm)$/.test(ext) };
  }
  const form = new FormData();
  form.append("file", file);
  return request("/api/admin/upload", "POST", form);
}

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong.");
