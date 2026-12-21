import type { Metadata } from "next";
import { dmSerif, inter } from "@/fonts";
import "../globals.css";
import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { DialogProvider } from "@/components/ui/dialog-provider";
import messages from "@/messages/en.json";
import { BrandProvider } from "@/components/brand/BrandProvider";
import { brandingIcons, getBranding } from "@/lib/site/branding";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Hadiana Console",
    robots: { index: false, follow: false },
    icons: await brandingIcons(),
  };
}

export default async function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The console is English-only and lives outside [locale], but shared
  // components (dialogs, user menu, form fields) use next-intl.
  setRequestLocale("en");
  const branding = await getBranding();

  return (
    <html lang="en" className={`${inter.variable} ${dmSerif.variable}`}>
      <body>
        <NextIntlClientProvider locale="en" messages={messages}>
          <BrandProvider logos={branding.logos}>
            <DialogProvider>{children}</DialogProvider>
          </BrandProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}