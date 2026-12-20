"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { BRAND_VIDEO_URL } from "@/lib/site";

/** The company logo animation in its own 9:16 shape. Plays once, silently, then rests on the logo. */
export default function BrandIntroVideo({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"idle" | "playing" | "paused" | "ended" | "failed">("idle");
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.muted = true;
    // Browsers may refuse to autoplay; the play button is already there for that case.
    v.play().catch(() => {});
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const replay = () => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  };
  const fullscreen = () => {
    const v = ref.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (v?.requestFullscreen) v.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.();
  };

  const playing = state === "playing";
  const control = "icon-btn text-charcoal hover:bg-light-grey";

  return (
    <figure className={`overflow-hidden rounded-md bg-white text-charcoal ${className}`}>
      <div className="relative aspect-[9/16]">
        <video
          ref={ref}
          src={BRAND_VIDEO_URL}
          poster="/brand/intro-poster.jpg"
          muted
          playsInline
          preload="metadata"
          aria-label="Sri Maha Industries logo animation"
          onPlay={() => setState("playing")}
          onPause={() => setState((s) => (s === "playing" ? "paused" : s))}
          onEnded={() => setState("ended")}
          onError={() => setState("failed")}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          className="size-full object-contain"
        />
        {(state === "ended" || state === "failed") && (
          <div className="absolute inset-0 flex items-center justify-center bg-white p-[10%]">
            <Image src="/brand/logo.png" alt="Sri Maha Industries" width={320} height={320} />
          </div>
        )}
      </div>
      {state !== "failed" && (
        <div className="flex justify-center border-t border-line [&_:focus-visible]:outline-brand-navy">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"} className={control}>
            {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
          <button type="button" onClick={replay} aria-label="Replay video" className={control}>
            <RotateCcw className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => ref.current && (ref.current.muted = !ref.current.muted)}
            aria-label={muted ? "Turn sound on" : "Mute video"}
            className={control}
          >
            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
          </button>
          <button type="button" onClick={fullscreen} aria-label="Watch full screen" className={control}>
            <Maximize2 className="size-5" />
          </button>
        </div>
      )}
    </figure>
  );
}
