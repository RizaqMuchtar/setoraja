import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "setoraja_resident_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

export type ResidentSession = {
  id: string;
  residentCode: string;
  fullName: string;
  expiresAt: string;
};

/**
 * Sesi warga disimpan pada cookie terpisah dari admin agar keduanya
 * bisa login bersamaan di device yang sama.
 * `id` WAJIB UUID asli dari tabel users supaya FK (resident_id) tetap valid.
 */
export async function createResidentSession(user: {
  id: string;
  residentCode: string;
  fullName: string;
}) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const sessionData: ResidentSession = {
    id: user.id,
    residentCode: user.residentCode,
    fullName: user.fullName,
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

export async function getResidentSession(): Promise<ResidentSession | null> {
  const cookie = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!cookie) return null;

  try {
    const sessionData = JSON.parse(
      Buffer.from(cookie, "base64").toString("utf-8")
    ) as ResidentSession;

    if (new Date(sessionData.expiresAt) < new Date()) {
      return null;
    }
    return sessionData;
  } catch {
    return null;
  }
}

export async function deleteResidentSession() {
  (await cookies()).delete(SESSION_COOKIE_NAME);
}
