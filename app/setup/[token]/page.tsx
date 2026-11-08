import { notFound } from "next/navigation";
import RegisterClient from "./register-client";

// Halaman setup darurat: hanya bisa dibuka lewat URL dengan token rahasia.
// Contoh: http://localhost:3000/setup/setoraja-setup-9f3a
export const dynamic = "force-dynamic";

const SETUP_TOKEN = process.env.SETUP_TOKEN || "setoraja-setup-9f3a";

export default async function SetupRegisterPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (token !== SETUP_TOKEN) {
    notFound();
  }

  return <RegisterClient token={token} />;
}
