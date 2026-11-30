import type { Metadata } from "next";
import { dmSerif, inter } from "@/fonts";
import "./globals.css";
import { NotFoundView } from "@/components/NotFoundView";

export const metadata: Metadata = {
  title: "পাতাটি পাওয়া যায়নি · Page not found | Krishi",
  robots: { index: false, follow: false },
};

/**
 * 404 for any URL that matches no route. The site has several root layouts
 * (Bangla/English site, admin console), so this page renders on its own and
 * shows both languages.
 */
export default function GlobalNotFound() {
  return (
    <html lang="bn" className={`${inter.variable} ${dmSerif.variable}`}>
      <body>
        <NotFoundView
          title="পাতাটি পাওয়া যায়নি"
          body="আপনি যে পাতাটি খুঁজছেন সেটি নেই, সরানো হয়েছে, অথবা ঠিকানাটি ভুল লেখা হয়েছে।"
          extra={
            <p className="text-[13.5px] leading-[1.6] text-ink-muted">
              Page not found. The page you are looking for doesn&apos;t exist or has moved.
            </p>
          }
          primary={{ href: "/", label: "হোমপেজে যান" }}
          secondary={{ href: "/en", label: "English home" }}
        />
      </body>
    </html>
  );
}
