"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { BRAND_VIDEO_URL } from "@/lib/site";
import type { ProductVideo } from "@/lib/types";
import { youtubeId } from "@/lib/video";
import Sheet, { SheetHeader } from "./Sheet";

function thumbnail(v: ProductVideo): string {
  const yt = youtubeId(v.video_url);
  if (yt) return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
  return v.thumbnail_url || "/brand/logo.png";
}

export default function VideoGallery({ videos }: { videos: ProductVideo[] }) {
  const [active, setActive] = useState<ProductVideo | null>(null);
  const yt = active && youtubeId(active.video_url);
  const portrait = active?.video_url === BRAND_VIDEO_URL;

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {videos.map((v) => (
          <li key={v.id}>
            <button
              type="button"
              onClick={() => setActive(v)}
              className="group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-md border border-line bg-white text-left hover:shadow-lg"
            >
              <span className="relative block aspect-video w-full bg-light-grey">
                <Image
                  src={thumbnail(v)}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                  className="object-contain"
                />
                <span className="absolute bottom-3 left-3 flex size-12 items-center justify-center rounded-full bg-brand-red text-white group-hover:bg-brand-red-dark">
                  <Play className="size-5 fill-current" />
                </span>
                {v.duration && (
                  <span className="absolute bottom-3 right-3 rounded bg-charcoal px-2 py-0.5 text-sm font-semibold text-white">
                    {v.duration}
                  </span>
                )}
              </span>
              <span className="block p-4">
                <span className="block font-bold leading-snug group-hover:text-brand-red">{v.title}</span>
                {v.description && (
                  <span className="mt-1 line-clamp-2 text-sm text-muted">{v.description}</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Sheet
        open={Boolean(active)}
        onClose={() => setActive(null)}
        side="center"
        label={active?.title || "Video"}
        className={portrait ? "max-w-sm" : ""}
      >
        {active && (
          <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
            <SheetHeader title={active.title} onClose={() => setActive(null)} />
            {yt ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`}
                title={active.title}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full bg-black"
              />
            ) : (
              <video
                src={active.video_url}
                controls
                autoPlay
                playsInline
                className={`min-h-0 w-full ${portrait ? "aspect-[9/16] bg-white" : "max-h-[75dvh] bg-black"}`}
              />
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}
