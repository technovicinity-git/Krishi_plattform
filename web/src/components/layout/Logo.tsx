import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { logoSrc } from "@/lib/brand";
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
      <Image
        src={logoSrc(locale)}
        alt={t("brand")}
        fill
        priority
        sizes="200px"
        className="object-contain object-left"
      />
    </Link>
  );
}