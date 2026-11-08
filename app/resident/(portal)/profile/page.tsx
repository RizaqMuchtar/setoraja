import { getResidentSession } from "@/lib/auth/resident-session";
import { getResidentById } from "@/lib/api/resident-portal";
import ProfileClient from "./profile-client";

export default async function ProfilePage() {
  const session = await getResidentSession();
  const profile = session ? await getResidentById(session.id) : null;

  if (!profile) {
    return (
      <div className="p-6 text-sm text-gray-500">
        Data warga tidak ditemukan.
      </div>
    );
  }

  return <ProfileClient profile={profile} />;
}
