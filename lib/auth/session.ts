import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "setoraja_admin_session";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";

export async function createSession(username: string) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const sessionData = JSON.stringify({ username, role: "officer", expiresAt });
  
  // In real app, you would sign this
  const session = btoa(sessionData);

  (await cookies()).set(SESSION_COOKIE_NAME, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
  });
}

export async function verifySession() {
  const cookie = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!cookie) return null;

  try {
    const sessionData = JSON.parse(atob(cookie));
    if (new Date(sessionData.expiresAt) < new Date()) {
      return null;
    }
    return sessionData;
  } catch (e) {
    return null;
  }
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE_NAME);
}
