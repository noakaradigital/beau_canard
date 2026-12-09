import Image from "next/image";

export function ProductImagePlaceholder({ alt }: { alt: string }) {
  return (
    <Image
      src="/images/no-image.svg"
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, 55vw"
      className="object-cover"
    />
  );
}
