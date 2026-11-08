"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Gift, History, User } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { name: "Home", href: "/resident/home", icon: Home },
  { name: "Katalog", href: "/resident/rewards", icon: Gift },
  { name: "Riwayat", href: "/resident/history", icon: History },
  { name: "Profil", href: "/resident/profile", icon: User },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="shrink-0 border-t border-gray-200 bg-white">
      <div className="flex items-stretch justify-around">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                isActive ? "text-green-700" : "text-gray-400 hover:text-gray-600"
              )}
            >
              <tab.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              {tab.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
