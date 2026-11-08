import { NextResponse } from "next/server";
import { deleteResidentSession } from "@/lib/auth/resident-session";

export async function POST() {
  await deleteResidentSession();
  return NextResponse.json({ success: true });
}
