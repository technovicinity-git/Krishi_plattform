"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOGOS, type LogoUrls } from "@/lib/brand";

const BrandContext = createContext<LogoUrls>(DEFAULT_LOGOS);

/** Gives every client component the logos chosen in CMS → Branding. */
export function BrandProvider({ logos, children }: { logos: LogoUrls; children: React.ReactNode }) {
  return <BrandContext.Provider value={logos}>{children}</BrandContext.Provider>;
}

export function useLogos(): LogoUrls {
  return useContext(BrandContext);
}
