import { NextResponse, type NextRequest } from "next/server";
import { isSeoLocale } from "./lib/seo-locales";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const segment = request.nextUrl.pathname.split("/")[1];
  if (isSeoLocale(segment)) {
    headers.set("x-civic-locale", segment);
  } else {
    headers.delete("x-civic-locale");
  }
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/fr/:path*", "/bn/:path*", "/en/:path*", "/ar/:path*", "/ps/:path*"],
};
