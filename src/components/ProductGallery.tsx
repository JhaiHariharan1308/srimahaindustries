"use client";

import React, { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Rotate3d, ZoomIn, ZoomOut } from "lucide-react";
import type { ProductImage } from "@/lib/types";
import Photo from "./Photo";
import Sheet, { SheetHeader } from "./Sheet";

/** A turntable view needs a real set of photos taken around the machine. */
const MIN_360_FRAMES = 8;

export default function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [spin, setSpin] = useState<number | null>(null);

  const frames = images.filter((i) => i.is_360);
  const has360 = frames.length >= MIN_360_FRAMES;
  const photos = images.length ? images.map((i) => i.image_url) : ["/brand/logo.png"];

  const goTo = (i: number) => {
    const el = track.current;
    const next = (i + photos.length) % photos.length;
    setActive(next);
    el?.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="min-w-0">
      <div className="relative -mx-4 border-y border-line bg-white sm:mx-0 sm:rounded-md sm:border">
        {spin !== null ? (
          <div className="relative aspect-square">
            <Photo
              src={frames[spin].image_url}
              alt={`${name}, view ${spin + 1} of ${frames.length}`}
              sizes="(min-width: 1024px) 620px, 100vw"
              eager
              className="p-6"
            />
            <input
              type="range"
              min={0}
              max={frames.length - 1}
              value={spin}
              onChange={(e) => setSpin(Number(e.target.value))}
              aria-label="Turn the machine"
              className="absolute inset-x-8 bottom-4 h-11 accent-brand-red"
            />
          </div>
        ) : (
          <div
            ref={track}
            onScroll={(e) => {
              const el = e.currentTarget;
              setActive(Math.round(el.scrollLeft / el.clientWidth));
            }}
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
            role="group"
            aria-label="Photos"
          >
            {photos.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setZoomOpen(true)}
                tabIndex={i === active ? 0 : -1}
                aria-label={`Enlarge photo ${i + 1}`}
                className="relative aspect-square w-full shrink-0 cursor-zoom-in snap-center focus-visible:-outline-offset-4"
              >
                <Photo
                  src={src}
                  alt={`${name}, photo ${i + 1}`}
                  sizes="(min-width: 1024px) 620px, 100vw"
                  eager={i === 0}
                  className="p-4 sm:p-8"
                />
              </button>
            ))}
          </div>
        )}

        <div className="absolute right-2 top-2 flex gap-2">
          {has360 && (
            <button
              type="button"
              aria-pressed={spin !== null}
              onClick={() => setSpin(spin === null ? 0 : null)}
              className="btn btn-outline px-3 aria-pressed:bg-charcoal aria-pressed:text-white"
            >
              <Rotate3d className="size-5" />
              360°
            </button>
          )}
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Zoom photo"
            className="icon-btn border border-line bg-white hover:border-charcoal"
          >
            <ZoomIn className="size-5" />
          </button>
        </div>
        {photos.length > 1 && spin === null && (
          <p className="absolute bottom-3 right-3 rounded bg-charcoal px-2 py-1 text-sm font-semibold tabular-nums text-white sm:hidden">
            {active + 1} / {photos.length}
          </p>
        )}
      </div>

      {photos.length > 1 && spin === null && (
        <div className="mt-3 hidden gap-2 sm:flex">
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === active}
              className="relative size-20 cursor-pointer rounded border border-line bg-white hover:border-charcoal aria-pressed:border-2 aria-pressed:border-brand-red"
            >
              <Photo src={src} alt="" sizes="80px" className="p-1.5" />
            </button>
          ))}
        </div>
      )}

      <Sheet
        open={zoomOpen}
        onClose={() => {
          setZoomOpen(false);
          setZoomed(false);
        }}
        side="full"
        label={`Photos of ${name}`}
      >
        <div className="flex h-full flex-col">
          <SheetHeader title={name} onClose={() => setZoomOpen(false)} />
          <div className="min-h-0 flex-1 overflow-auto">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? "Zoom out" : "Zoom in"}
              className={`relative block ${
                zoomed ? "h-[220%] w-[220%] cursor-zoom-out" : "size-full cursor-zoom-in"
              }`}
            >
              <Photo src={photos[active]} alt={`${name}, photo ${active + 1}`} sizes={zoomed ? "220vw" : "100vw"} eager />
            </button>
          </div>
          <div className="flex items-center justify-center gap-2 border-t border-line p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {photos.length > 1 && (
              <button type="button" onClick={() => goTo(active - 1)} aria-label="Previous photo" className="icon-btn hover:bg-light-grey">
                <ChevronLeft className="size-6" />
              </button>
            )}
            <button type="button" onClick={() => setZoomed((z) => !z)} className="btn btn-outline min-w-32">
              {zoomed ? <ZoomOut className="size-5" /> : <ZoomIn className="size-5" />}
              {zoomed ? "Zoom out" : "Zoom in"}
            </button>
            {photos.length > 1 && (
              <button type="button" onClick={() => goTo(active + 1)} aria-label="Next photo" className="icon-btn hover:bg-light-grey">
                <ChevronRight className="size-6" />
              </button>
            )}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
