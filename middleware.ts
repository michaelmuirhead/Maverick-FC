import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth/session";

// Gates every route (including any future crest/kit asset routes — GDD
// Section 3 treats private deployment as load-bearing) behind the passcode.
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/login") return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verifyToken(token)) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Everything except Next.js internals and the favicon.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.json).*)"],
};
