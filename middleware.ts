import { NextRequest, NextResponse } from "next/server";

const ADMIN_COOKIE_NAME = "setoraja_admin_session";
const RESIDENT_COOKIE_NAME = "setoraja_resident_session";

/**
 * Cek validitas cookie sesi (base64 JSON dengan field expiresAt).
 * Dipakai untuk admin & warga (cookie terpisah).
 */
function isValidSession(value?: string): boolean {
  if (!value) return false;
  try {
    const data = JSON.parse(atob(value)) as { expiresAt?: string };
    if (!data.expiresAt) return false;
    return new Date(data.expiresAt) >= new Date();
  } catch {
    return false;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Proteksi /admin (cookie admin)
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") return NextResponse.next();

    if (!isValidSession(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  // Proteksi /resident (cookie warga) — cookie terpisah dari admin
  if (pathname.startsWith("/resident")) {
    if (pathname === "/resident/login") return NextResponse.next();

    if (!isValidSession(request.cookies.get(RESIDENT_COOKIE_NAME)?.value)) {
      return NextResponse.redirect(new URL("/resident/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/resident/:path*"],
};
