import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "setoraja_admin_session";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect /admin routes
  if (pathname.startsWith("/admin")) {
    // Allow /admin/login
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const session = request.cookies.get(SESSION_COOKIE_NAME);
    
    if (!session) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    try {
      // Basic verification (atob check)
      const sessionData = JSON.parse(atob(session.value));
      if (new Date(sessionData.expiresAt) < new Date()) {
        return NextResponse.redirect(new URL("/admin/login", request.url));
      }
    } catch (e) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
