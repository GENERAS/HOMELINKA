import { NextResponse, type NextRequest } from "next/server";

import { MARKET_COOKIE } from "@/lib/short-stay";

export function proxy(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("mode");
  const response = NextResponse.next();
  if (mode === "short_stay" || mode === "long_term") {
    response.cookies.set(MARKET_COOKIE, mode, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
