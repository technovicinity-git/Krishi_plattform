"use client";

import Image from "next/image";
import { logoSrc } from "@/lib/brand";
import { useLogos } from "./BrandProvider";

interface Props {
  /** Page language: the Bangla logo for "bn", English otherwise. */
  locale?: string | null;
  alt: string;
  /** For next/image "fill" inside a sized, relative parent. */
  sizes?: string;
  className?: string;
  /** Plain <img> with this height in px, for places without a sized parent. */
  height?: number;
}

/** The site logo in the page's language, as uploaded in CMS → Branding. */
export function BrandLogo({ locale, alt, sizes = "200px", className, height }: Props) {
  const src = logoSrc(locale, useLogos());
  if (height) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- logo of unknown size; no resizing needed
      <img src={src} alt={alt} style={{ height }} className={className ?? "w-auto object-contain"} />
    );
  }
  return <Image src={src} alt={alt} fill priority sizes={sizes} className={className ?? "object-contain object-left"} />;
}
