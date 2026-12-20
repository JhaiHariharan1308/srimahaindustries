"use client";

import React, { useState } from "react";
import type { ProductVideo } from "@/lib/types";
import VideoGallery from "./VideoGallery";

export default function VideosClient({
  videos,
  categories,
}: {
  videos: ProductVideo[];
  categories: { name: string; slug: string }[];
}) {
  const [category, setCategory] = useState("");
  const [type, setType] = useState("");
  // Only offer filters that lead to a video.
  const types = [...new Set(videos.map((v) => v.video_type))];
  const used = categories.filter((c) => videos.some((v) => v.category_slug === c.slug));
  const shown = videos.filter(
    (v) => (!category || v.category_slug === category) && (!type || v.video_type === type)
  );

  return (
    <>
      <div className="mt-6 grid gap-3 sm:flex">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="field sm:w-72"
        >
          <option value="">All categories</option>
          {used.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          aria-label="Filter by type"
          className="field sm:w-64"
        >
          <option value="">All types</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="mt-6">
        {shown.length ? (
          <VideoGallery videos={shown} />
        ) : (
          <p className="py-10 text-muted">No videos match both filters.</p>
        )}
      </div>
    </>
  );
}
