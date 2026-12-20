import Image from "next/image";

/** Fills its (relatively positioned) parent without cropping the machine. */
export default function Photo({
  src,
  alt,
  sizes,
  eager = false,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      className={`object-contain ${className}`}
    />
  );
}
