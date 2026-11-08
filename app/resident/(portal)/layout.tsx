import { redirect } from "next/navigation";
import { getResidentSession } from "@/lib/auth/resident-session";
import MobileFrame from "@/components/resident/mobile-frame";
import BottomNav from "@/components/resident/bottom-nav";

export default async function ResidentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getResidentSession();
  if (!session) redirect("/resident/login");

  return (
    <MobileFrame>
      <main className="flex-1 overflow-y-auto">{children}</main>
      <BottomNav />
    </MobileFrame>
  );
}
