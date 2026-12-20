import { isOwnFile } from "./site";

/** The YouTube video id in a watch, share, shorts or embed link, or null. */
export function youtubeId(url: string): string | null {
  const m = url.match(
    /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/
  );
  return m ? m[1] : null;
}

export function isPlayableVideoUrl(url: string): boolean {
  return Boolean(youtubeId(url)) || (isOwnFile(url) && /\.(mp4|webm)$/i.test(url));
}
