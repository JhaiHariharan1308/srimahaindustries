import type { Metadata } from "next";
import Link from "next/link";
import BrandIntroVideo from "@/components/BrandIntroVideo";
import VideosClient from "@/components/VideosClient";
import { getCategories, getVideos } from "@/lib/queries";
import { BRAND_VIDEO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Videos",
  description: "Videos of Sri Maha Industries machines at work, with cleaning and maintenance guides.",
};

export default function VideosPage() {
  const videos = getVideos().filter((v) => v.video_url !== BRAND_VIDEO_URL);
  return (
    <div className="shell py-8 sm:py-12">
      <h1 className="display text-3xl leading-tight sm:text-4xl">Videos</h1>
      {videos.length > 0 ? (
        <VideosClient videos={videos} categories={getCategories().map(({ name, slug }) => ({ name, slug }))} />
      ) : (
        <div className="mt-6 grid gap-8 md:grid-cols-[16rem_1fr] md:items-center md:gap-14">
          <BrandIntroVideo className="mx-auto w-[min(70vw,16rem)] border border-line" />
          <div>
            <h2 className="section-title">Want to see a machine working?</h2>
            <p className="mt-3 max-w-prose text-lg leading-relaxed text-steel">
              Demonstration videos are not on the website yet. Tell us which machine you are
              interested in, or visit the factory to see it run.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/contact" className="btn btn-primary">
                Ask for a demonstration
              </Link>
              <Link href="/products" className="btn btn-outline">
                Browse machines
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
