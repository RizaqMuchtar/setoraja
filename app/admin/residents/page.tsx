import { getResidents } from "@/lib/api/residents";
import ResidentsClient from "./residents-client";

// Data selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

export default async function ResidentsPage() {
  const residents = (await getResidents()) ?? [];

  return <ResidentsClient initialResidents={residents} />;
}
