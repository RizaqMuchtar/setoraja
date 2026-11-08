import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "setoraja_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

export type SessionData = {
  id: string;
  username: string;
  fullName: string;
  role: string;
  expiresAt: string;
};

export async function createSession(user: {
  id: string;
  username: string;
  fullName: string;
  role?: string;
}) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const sessionData: SessionData = {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role ?? "officer",
    expiresAt: expiresAt.toISOString(),
  };

  const session = Buffer.from(JSON.stringify(sessionData)).toString("base64");

  (await cookies()).set(SESSION_COOKIE_NAME, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
  });
}

export async function verifySession(): Promise<SessionData | null> {
  const cookie = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!cookie) return null;

  try {
    const sessionData = JSON.parse(
      Buffer.from(cookie, "base64").toString("utf-8")
    ) as SessionData;

    if (new Date(sessionData.expiresAt) < new Date()) {
      return null;
    }
    return sessionData;
  } catch {
    return null;
  }
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE_NAME);
}
