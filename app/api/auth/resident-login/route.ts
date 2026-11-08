import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyPassword } from "@/lib/auth/password";
import { createResidentSession } from "@/lib/auth/resident-session";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { message: "Username dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const u = String(username).trim();
    const p = String(password);
    const supabase = await createClient();

    // Cari warga berdasarkan username atau email
    let { data: user } = await supabase
      .from("users")
      .select("*")
      .eq("role", "resident")
      .eq("username", u)
      .maybeSingle();

    if (!user) {
      const { data: byEmail } = await supabase
        .from("users")
        .select("*")
        .eq("role", "resident")
        .eq("email", u)
        .maybeSingle();
      user = byEmail;
    }

    if (!user) {
      return NextResponse.json(
        { message: "Username atau kata sandi salah." },
        { status: 401 }
      );
    }

    if (!verifyPassword(p, user.password_hash)) {
      return NextResponse.json(
        { message: "Username atau kata sandi salah." },
        { status: 401 }
      );
    }

    if (user.status !== "active") {
      return NextResponse.json(
        {
          message:
            "Akun Anda telah dinonaktifkan. Silakan hubungi pengurus RW06.",
        },
        { status: 403 }
      );
    }

    await createResidentSession({
      id: user.id,
      residentCode: user.resident_code,
      fullName: user.full_name,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Resident login error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan internal." },
      { status: 500 }
    );
  }
}
