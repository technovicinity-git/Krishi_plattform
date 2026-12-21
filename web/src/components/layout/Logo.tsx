"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { cn } from "@/lib/cn";

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  const t = useTranslations("app.userMenu");
  const locale = useLocale();
  return (
    <Link
      href="/"
      aria-label={t("home")}
      className={cn("relative block h-[56px] w-[200px]", className)}
    >
      <BrandLogo locale={locale} alt={t("brand")} sizes="200px" />
    </Link>
  );
}
