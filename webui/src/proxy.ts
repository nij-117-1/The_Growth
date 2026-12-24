/**
 * Passes the requested path to server code so sign-in can return the user to it.
 * It does not authorise anything: every page and Server Action checks identity itself.
 */
import { NextResponse, type NextRequest } from "next/server";
import { PATH_HEADER } from "@/lib/request-path";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, request.nextUrl.pathname + request.nextUrl.search.replace(/[?&]_rsc=[^&]*/, ""));
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next|favicon.ico|.*\\.).*)",
      // Server Actions can carry large uploads; do not buffer them here.
      missing: [{ type: "header", key: "next-action" }],
    },
  ],
};
