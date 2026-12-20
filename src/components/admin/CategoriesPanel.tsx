"use client";

import React, { useState } from "react";
import type { Category } from "@/lib/types";
import Photo from "../Photo";
import { Field, Message, useAction } from "./forms";
import { request, upload } from "./request";

function CategoryForm({
  category,
  refresh,
  onDone,
}: {
  category: Category | null;
  refresh: () => Promise<void>;
  onDone?: () => void;
}) {
  const { busy, result, run } = useAction();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const form = new FormData(el);
        run(async () => {
          const image = form.get("image");
          let image_url: string | undefined;
          if (image instanceof File && image.size > 0) {
            const r = await upload(image);
            if (r.video) throw new Error("Choose a photo, not a video.");
            image_url = r.url;
          }
          await request(
            category ? `/api/categories/${category.id}` : "/api/categories",
            category ? "PATCH" : "POST",
            { name: form.get("name"), description: form.get("description"), image_url }
          );
          await refresh();
          el.reset();
          onDone?.();
          return "Category added.";
        });
      }}
    >
      <Field label="Name">
        <input name="name" required defaultValue={category?.name} className="field" />
      </Field>
      <Field label="Description">
        <textarea name="description" rows={2} defaultValue={category?.description ?? ""} className="field" />
      </Field>
      <Field label={category ? "Replace photo" : "Photo"}>
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="field" />
      </Field>
      <Message {...result} />
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className="btn btn-primary">
          {busy ? "Saving…" : category ? "Save" : "Add category"}
        </button>
        {category && (
          <button type="button" onClick={onDone} className="btn btn-outline">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function CategoriesPanel({
  categories,
  refresh,
}: {
  categories: Category[];
  refresh: () => Promise<void>;
}) {
  const { busy, result, run } = useAction();
  const [editing, setEditing] = useState<number | null>(null);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <section className="min-w-0">
        <h1 className="section-title">Categories</h1>
        <div className="mt-4">
          <Message {...result} />
        </div>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {categories.map((c) => (
            <li key={c.id} className="py-3">
              {editing === c.id ? (
                <CategoryForm category={c} refresh={refresh} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className={`relative size-16 shrink-0 ${c.is_active ? "" : "opacity-40"}`}>
                    <Photo src={c.image_url || "/brand/logo.png"} alt="" sizes="64px" />
                  </div>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="font-bold leading-snug">{c.name}</p>
                    <p className="text-sm text-muted">
                      {c.product_count} on the website{!c.is_active && ", category hidden"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditing(c.id)} aria-label={`Edit ${c.name}`} className="btn btn-outline px-4">
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`${c.is_active ? "Hide" : "Show"} ${c.name}`}
                      onClick={() =>
                        run(async () => {
                          await request(`/api/categories/${c.id}`, "PATCH", { is_active: c.is_active ? 0 : 1 });
                          await refresh();
                        })
                      }
                      className="btn btn-outline min-w-18 px-4"
                    >
                      {c.is_active ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">
          Hiding a category removes it from menus. Its machines stay in the full catalogue.
        </p>
      </section>
      <section>
        <h2 className="display mb-4 text-xl">Add a category</h2>
        <CategoryForm category={null} refresh={refresh} />
      </section>
    </div>
  );
}
