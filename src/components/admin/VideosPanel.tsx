"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import { BRAND_VIDEO_URL } from "@/lib/site";
import type { Category, Product, ProductVideo } from "@/lib/types";
import { Field, Message, useAction } from "./forms";
import { request, upload } from "./request";

const TYPES = [
  "Product Demonstration",
  "Machine Working Video",
  "Manufacturing Process",
  "Cleaning & Maintenance",
  "Before & After",
  "Technical Explanation",
];

/** Uses the uploaded file when there is one, otherwise the pasted link. */
async function videoUrl(form: FormData): Promise<string> {
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    const r = await upload(file);
    if (!r.video) throw new Error("That is a photo. Choose an MP4 or WebM video.");
    return r.url;
  }
  const link = String(form.get("link") || "").trim();
  if (!link) throw new Error("Upload a video or paste a YouTube link.");
  return link;
}

const source = (
  <>
    <Field label="YouTube link">
      <input name="link" type="url" placeholder="https://youtu.be/…" className="field" />
    </Field>
    <Field label="Or upload a video" hint="MP4 or WebM, up to 100 MB.">
      <input name="file" type="file" accept="video/mp4,video/webm" className="field" />
    </Field>
  </>
);

function VideoRow({ video: v, refresh }: { video: ProductVideo; refresh: () => Promise<void> }) {
  const { busy, result, run } = useAction();
  const isIntro = v.title.includes("Official Brand Introduction");
  const placeholder = v.video_url === BRAND_VIDEO_URL && !isIntro;

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-bold leading-snug">{v.title}</p>
          <p className="text-sm text-muted">
            {v.video_type}, {v.is_active ? "on the website" : "hidden"}
          </p>
        </div>
        <div className="flex gap-2">
          {!placeholder && (
            <button
              type="button"
              disabled={busy}
              aria-label={`${v.is_active ? "Hide" : "Show"} ${v.title}`}
              onClick={() =>
                run(async () => {
                  await request(`/api/videos/${v.id}`, "PATCH", { is_active: v.is_active ? 0 : 1 });
                  await refresh();
                })
              }
              className="btn btn-outline min-w-18 px-4"
            >
              {v.is_active ? "Hide" : "Show"}
            </button>
          )}
          {!isIntro && (
            <button
              type="button"
              disabled={busy}
              aria-label={`Delete ${v.title}`}
              onClick={() => {
                if (!confirm(`Delete “${v.title}”?`)) return;
                run(async () => {
                  await request(`/api/videos/${v.id}`, "DELETE");
                  await refresh();
                });
              }}
              className="icon-btn text-muted hover:bg-red-50 hover:text-brand-red"
            >
              <Trash2 className="size-5" />
            </button>
          )}
        </div>
      </div>
      {placeholder && (
        <details className="mt-3 rounded-md bg-light-grey px-4">
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">
            This entry needs a real video. Add one
          </summary>
          <form
            className="space-y-4 pb-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              run(async () => {
                await request(`/api/videos/${v.id}`, "PATCH", {
                  video_url: await videoUrl(form),
                  is_active: 1,
                });
                await refresh();
              });
            }}
          >
            {source}
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy ? "Uploading…" : "Save and show"}
            </button>
          </form>
        </details>
      )}
      <div className="mt-2">
        <Message {...result} />
      </div>
    </li>
  );
}

export default function VideosPanel({
  videos,
  categories,
  products,
  refresh,
}: {
  videos: ProductVideo[];
  categories: Category[];
  products: Product[];
  refresh: () => Promise<void>;
}) {
  const { busy, result, run } = useAction();

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <section className="min-w-0">
        <h1 className="section-title">Videos</h1>
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {videos.map((v) => (
            <VideoRow key={v.id} video={v} refresh={refresh} />
          ))}
        </ul>
      </section>
      <section>
        <h2 className="display mb-4 text-xl">Add a video</h2>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const el = e.currentTarget;
            const form = new FormData(el);
            run(async () => {
              const product = products.find((p) => p.id === Number(form.get("product_id")));
              await request("/api/videos", "POST", {
                title: form.get("title"),
                video_type: form.get("video_type"),
                product_id: product?.id,
                category_slug: product?.category_slug || form.get("category_slug"),
                thumbnail_url: product?.images[0]?.image_url,
                video_url: await videoUrl(form),
              });
              await refresh();
              el.reset();
              return "Video added.";
            });
          }}
        >
          <Field label="Title">
            <input name="title" required className="field" />
          </Field>
          <Field label="Machine">
            <select name="product_id" className="field">
              <option value="">Not for one machine</option>
              {[...products]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Category" hint="Used when no machine is chosen.">
            <select name="category_slug" className="field">
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type">
            <select name="video_type" className="field">
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          {source}
          <Message {...result} />
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? "Saving…" : "Add video"}
          </button>
        </form>
      </section>
    </div>
  );
}
