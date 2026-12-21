import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

/**
 * Runs before every page request: picks the language (Bangla without a
 * prefix, English under /en). Sessions are the app's own signed cookie
 * (lib/auth/session.ts); Supabase Auth is not used.
 */
export default function proxy(request: NextRequest) {
  // The console moved from /krishi-console to /hadiana-console: keep old links working.
  const oldConsole = request.nextUrl.pathname.match(/^(?:\/(?:en|bn))?\/krishi-console(\/.*)?$/);
  if (oldConsole) {
    const url = request.nextUrl.clone();
    url.pathname = `/hadiana-console${oldConsole[1] ?? ""}`;
    return NextResponse.redirect(url, 308);
  }

  // The admin console is not localized: /en/hadiana-console/... -> /hadiana-console/...
  const consolePath = request.nextUrl.pathname.match(/^\/(?:en|bn)(\/hadiana-console(?:\/.*)?)$/);
  if (consolePath) {
    const url = request.nextUrl.clone();
    url.pathname = consolePath[1];
    return NextResponse.redirect(url);
  }

  return intlMiddleware(request);
}

export const config = {
  // Exclude: API, Next internals, admin console, and static files.
  matcher: ["/((?!api|_next|_vercel|hadiana-console|.*\\..*).*)"],
};
