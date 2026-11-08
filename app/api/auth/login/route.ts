import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth/session";
import { getOfficerByUsername, getAnyOfficer } from "@/lib/api/auth";

// Mode login sementara: kredensial dibaca dari .env.local (bypass Supabase Auth).
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "adminsetoraja";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { message: "Username dan password wajib diisi" },
        { status: 400 }
      );
    }

    const u = String(username).trim();
    const p = String(password);

    if (u !== ADMIN_USERNAME || p !== ADMIN_PASSWORD) {
      return NextResponse.json(
        { message: "Username atau password salah" },
        { status: 401 }
      );
    }

    // Resolve id officer asli dari DB (biar officer_id FK tetap valid).
    // Prioritas: cocok username -> officer apa saja. Wajib UUID asli.
    const dbOfficer =
      (await getOfficerByUsername(u).catch(() => null)) ??
      (await getAnyOfficer().catch(() => null));

    if (!dbOfficer) {
      return NextResponse.json(
        {
          message:
            "Belum ada akun petugas di database. Buat akun lewat halaman setup terlebih dahulu.",
        },
        { status: 500 }
      );
    }

    await createSession({
      id: dbOfficer.id,
      username: dbOfficer.username,
      fullName: dbOfficer.full_name,
      role: dbOfficer.role,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan internal" },
      { status: 500 }
    );
  }
}
