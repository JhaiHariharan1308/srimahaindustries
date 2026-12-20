"use client";

import React, { useRef, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { formatINR } from "@/lib/format";
import { BUSINESS_TYPES } from "@/lib/site";
import type { Category, Product } from "@/lib/types";
import Photo from "../Photo";
import { Field, Message, useAction } from "./forms";
import { request, upload } from "./request";

const PHASES = ["Single Phase", "Three Phase", "Single / Three Phase", "Non-Electric"];

function ProductForm({
  product,
  categories,
  onClose,
  refresh,
}: {
  product: Product | null;
  categories: Category[];
  onClose: (message?: string) => void;
  refresh: () => Promise<void>;
}) {
  const { busy, result, run } = useAction();
  const uploading = useAction();
  const file = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState(
    product?.images.map((i) => ({ url: i.image_url, is_360: Boolean(i.is_360) })) ?? []
  );
  const text = (name: keyof Product, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input name={name} defaultValue={(product?.[name] as string | number | null) ?? ""} className="field" {...props} />
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const body = {
          ...Object.fromEntries([...form].filter(([k]) => k !== "business_types")),
          features: String(form.get("features") || "").split("\n"),
          business_types: form.getAll("business_types"),
          in_stock: form.has("in_stock") ? 1 : 0,
          is_featured: form.has("is_featured") ? 1 : 0,
          is_active: form.has("is_active") ? 1 : 0,
          images,
        };
        run(async () => {
          await request(
            product ? `/api/products/${product.id}` : "/api/products",
            product ? "PATCH" : "POST",
            body
          );
          await refresh();
          onClose(product ? "Changes saved." : "Machine added.");
        });
      }}
      className="max-w-4xl"
    >
      <button type="button" onClick={() => onClose()} className="btn btn-outline px-4">
        <ArrowLeft className="size-4" />
        All products
      </button>
      <h1 className="section-title mt-5">{product ? "Edit machine" : "Add a machine"}</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Name" className="sm:col-span-2">
          {text("name", { required: true })}
        </Field>
        <Field label="Model">{text("model", { required: true })}</Field>
        <Field label="Category">
          <select name="category_id" required defaultValue={product?.category_id ?? ""} className="field">
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <textarea name="description" rows={3} defaultValue={product?.description ?? ""} className="field" />
        </Field>
      </div>

      <h2 className="mt-8 text-lg font-bold">Price</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Price before GST (₹)" hint="Leave empty to show “Price on request”.">
          {text("price", { type: "number", min: 0, step: "any" })}
        </Field>
        <Field label="GST (%)">
          <input
            name="gst_rate"
            type="number"
            min={0}
            max={100}
            step="any"
            defaultValue={product ? product.gst_rate ?? "" : 18}
            className="field"
          />
        </Field>
      </div>

      <h2 className="mt-8 text-lg font-bold">Specifications</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Motor, as shown">{text("motor_spec", { placeholder: "2 HP Single Phase" })}</Field>
        <Field label="Motor HP, for filters">{text("motor_hp", { type: "number", min: 0, step: "any" })}</Field>
        <Field label="Power connection">
          <select name="phase" defaultValue={product?.phase ?? "Single Phase"} className="field">
            {PHASES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field label="Capacity, as shown">{text("capacity", { placeholder: "80-100 kg/hr" })}</Field>
        <Field label="Capacity number, for filters" hint="For 80-100 kg/hr, use 90.">
          {text("capacity_numeric", { type: "number", min: 0, step: "any" })}
        </Field>
        <Field label="Weight">{text("weight")}</Field>
        <Field label="Dimensions">{text("dimensions")}</Field>
        <Field label="Chamber size">{text("chamber_size")}</Field>
        <Field label="Jali size">{text("jali_size")}</Field>
        <Field label="Hopper capacity">{text("hopper_capacity")}</Field>
      </div>
      <Field label="Features, one per line" className="mt-4">
        <textarea name="features" rows={4} defaultValue={product?.features.join("\n") ?? ""} className="field" />
      </Field>
      <fieldset className="mt-4">
        <legend className="label">Suits these businesses</legend>
        <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* The machine's own types come first, so none is lost or reordered by saving. */}
          {[...new Set<string>([...(product?.business_types ?? []), ...BUSINESS_TYPES])].map((b) => (
            <label key={b} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                name="business_types"
                value={b}
                defaultChecked={product?.business_types.includes(b)}
                className="size-5 accent-brand-red"
              />
              {b}
            </label>
          ))}
        </div>
      </fieldset>

      <h2 className="mt-8 text-lg font-bold">Photos</h2>
      <p className="text-sm text-muted">
        The first photo is the main one. For a turntable view, add 8 or more photos taken around the
        machine and tick 360° on each.
      </p>
      <ul className="mt-3 flex flex-wrap gap-3">
        {images.map((img, i) => (
          <li key={img.url} className="w-36 rounded-md border border-line p-2">
            <div className="relative h-28">
              <Photo src={img.url} alt={`Photo ${i + 1}`} sizes="144px" />
            </div>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={img.is_360}
                onChange={(e) =>
                  setImages(images.map((x) => (x === img ? { ...x, is_360: e.target.checked } : x)))
                }
                className="size-5 accent-brand-red"
              />
              360°
            </label>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={i === 0}
                onClick={() => setImages([img, ...images.filter((x) => x !== img)])}
                className="btn btn-outline flex-1 px-1 text-xs"
              >
                {i === 0 ? "Main" : "Make main"}
              </button>
              <button
                type="button"
                onClick={() => setImages(images.filter((x) => x !== img))}
                aria-label={`Remove photo ${i + 1}`}
                className="icon-btn hover:bg-red-50 hover:text-brand-red"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <input
        ref={file}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        tabIndex={-1}
        aria-label="Photo files"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          uploading.run(async () => {
            for (const f of files) {
              const r = await upload(f);
              if (r.video) throw new Error("That is a video. Add videos on the Videos page.");
              setImages((prev) => [...prev, { url: r.url, is_360: false }]);
            }
          });
        }}
      />
      <button
        type="button"
        disabled={uploading.busy}
        onClick={() => file.current?.click()}
        className="btn btn-outline mt-3"
      >
        <Upload className="size-4" />
        {uploading.busy ? "Uploading…" : "Upload photos"}
      </button>
      <div className="mt-3">
        <Message {...uploading.result} />
      </div>

      <div className="mt-6 flex flex-wrap gap-x-8 border-t border-line pt-4">
        {(
          [
            ["is_active", "Show on the website", product ? Boolean(product.is_active) : true],
            ["in_stock", "Available", product ? Boolean(product.in_stock) : true],
            ["is_featured", "Feature on the home page", Boolean(product?.is_featured)],
          ] as Array<[string, string, boolean]>
        ).map(([name, label, checked]) => (
          <label key={name} className="flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" name={name} defaultChecked={checked} className="size-5 accent-brand-red" />
            {label}
          </label>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        <Message {...result} />
        <button type="submit" disabled={busy || uploading.busy} className="btn btn-primary min-h-12 px-8">
          {busy ? "Saving…" : product ? "Save changes" : "Add machine"}
        </button>
      </div>
    </form>
  );
}

export default function ProductsPanel({
  products,
  categories,
  refresh,
}: {
  products: Product[];
  categories: Category[];
  refresh: () => Promise<void>;
}) {
  const { busy, result, run } = useAction();
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  const open = (p: Product | "new") => {
    setMessage("");
    setEditing(p);
    window.scrollTo({ top: 0 });
  };

  if (editing) {
    return (
      <ProductForm
        product={editing === "new" ? null : editing}
        categories={categories}
        refresh={refresh}
        onClose={(m) => {
          setEditing(null);
          setMessage(m || "");
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const q = query.trim().toLowerCase();
  const shown = products.filter(
    (p) =>
      (!category || p.category_id === Number(category)) &&
      (!q || `${p.name} ${p.model}`.toLowerCase().includes(q))
  );

  const toggle = (p: Product) =>
    run(async () => {
      await request(`/api/products/${p.id}`, "PATCH", { is_active: p.is_active ? 0 : 1 });
      await refresh();
      return `${p.name} is now ${p.is_active ? "hidden" : "on the website"}.`;
    });
  const remove = (p: Product) => {
    if (!confirm(`Delete “${p.name}”? This cannot be undone.`)) return;
    run(async () => {
      const r = await request<{ archived: boolean }>(`/api/products/${p.id}`, "DELETE");
      await refresh();
      return r.archived
        ? `${p.name} is in past enquiries, so it was hidden from the website instead of deleted.`
        : `${p.name} was deleted.`;
    });
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Products</h1>
        <button type="button" onClick={() => open("new")} className="btn btn-primary">
          <Plus className="size-5" />
          Add machine
        </button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_18rem]">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search products"
          placeholder="Name or model"
          className="field"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category" className="field">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4">
        <Message {...(result.text ? result : { ok: true, text: message })} />
      </div>
      <p className="mt-4 text-sm font-semibold">
        {shown.length} {shown.length === 1 ? "machine" : "machines"}
      </p>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {shown.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className={`relative size-16 shrink-0 ${p.is_active ? "" : "opacity-40"}`}>
              <Photo src={p.images[0]?.image_url || "/brand/logo.png"} alt="" sizes="64px" />
            </div>
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-bold leading-snug">{p.name}</p>
              <p className="text-sm text-muted">
                {p.price !== null
                  ? `${formatINR(p.price)}${p.gst_rate !== null ? ` + ${p.gst_rate}% GST` : ", GST not set"}`
                  : "Price on request"}
                {!p.is_active && ", hidden"}
              </p>
            </div>
            <div className="flex gap-2 max-sm:w-full">
              <button type="button" onClick={() => open(p)} aria-label={`Edit ${p.name}`} className="btn btn-outline px-4 max-sm:flex-1">
                <Pencil className="size-4" />
                Edit
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => toggle(p)}
                aria-label={`${p.is_active ? "Hide" : "Show"} ${p.name}`}
                className="btn btn-outline min-w-18 px-4"
              >
                {p.is_active ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => remove(p)}
                aria-label={`Delete ${p.name}`}
                className="icon-btn text-muted hover:bg-red-50 hover:text-brand-red"
              >
                <Trash2 className="size-5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
