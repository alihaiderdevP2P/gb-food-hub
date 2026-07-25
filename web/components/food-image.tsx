import { resolveFoodImageUrl } from "@/lib/images";
import Image from "next/image";

type FoodImageProps = {
  src?: string | null;
  alt?: string;
  className?: string;
} & (
  | { fill: true; width?: never; height?: never }
  | { fill?: false; width: number; height: number }
);

export function FoodImage({ src, alt = "", className, fill, width, height }: FoodImageProps) {
  const resolvedSrc = resolveFoodImageUrl(src);

  if (fill) {
    return <Image src={resolvedSrc} alt={alt} fill className={className} />;
  }

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      width={width}
      height={height}
      className={className}
    />
  );
}
