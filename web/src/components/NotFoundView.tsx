import Link from "next/link";

export interface NotFoundLink {
  href: string;
  label: string;
}

/**
 * The 404 screen: logo, a big "404", a short message and links home.
 * Plain markup (no next-intl), so it also works in global-not-found, which
 * renders outside every layout and provider.
 */
export function NotFoundView({
  title,
  body,
  primary,
  secondary,
  extra,
  homeHref = "/",
  fullScreen = true,
}: {
  title: React.ReactNode;
  body: React.ReactNode;
  primary: NotFoundLink;
  secondary?: NotFoundLink;
  /** A second language line under the message (global page only). */
  extra?: React.ReactNode;
  homeHref?: string;
  fullScreen?: boolean;
}) {
  return (
    <main
      className={
        fullScreen
          ? "flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-16"
          : "flex flex-col items-center justify-center px-4 py-16"
      }
    >
      <div className="flex w-full max-w-[520px] flex-col items-center gap-6 text-center">
        {fullScreen && (
          <Link href={homeHref} aria-label="Krishi" className="mb-2 block">
            {/* eslint-disable-next-line @next/next/no-img-element -- plain img: this page may render outside next/image's setup */}
            <img src="/logo.png" alt="Krishi" width={168} height={62} className="h-[62px] w-auto object-contain" />
          </Link>
        )}
        <p className="font-serif text-[88px] leading-none text-brand sm:text-[112px]">404</p>
        <div className="flex flex-col gap-3">
          <h1 className="font-serif text-[26px] leading-[1.2] text-ink sm:text-[30px]">{title}</h1>
          <p className="text-[15px] leading-[1.6] text-ink-secondary">{body}</p>
          {extra}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={primary.href}
            className="inline-flex h-[44px] items-center justify-center rounded-[8px] bg-brand px-6 text-[14px] font-bold text-white hover:bg-brand-hover"
          >
            {primary.label}
          </Link>
          {secondary && (
            <Link
              href={secondary.href}
              className="inline-flex h-[44px] items-center justify-center rounded-[8px] border border-border-light bg-white px-6 text-[14px] font-semibold text-ink-nav hover:bg-stone"
            >
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
