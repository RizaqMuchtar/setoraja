"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Package, Gift } from "lucide-react";

export default function ReportsTabs() {
  const pathname = usePathname();
  
  const tabs = [
    {
      name: "Setoran",
      href: "/admin/reports",
      icon: Package,
      active: pathname === "/admin/reports"
    },
    {
      name: "Penukaran Hadiah",
      href: "/admin/reports/redemptions",
      icon: Gift,
      active: pathname === "/admin/reports/redemptions"
    }
  ];

  return (
    <div className="border-b border-gray-200 mb-6">
      <nav className="-mb-px flex space-x-8">
        {tabs.map((tab) => (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              "flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors",
              tab.active
                ? "border-green-500 text-green-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            )}
          >
            <tab.icon size={18} className="mr-2" />
            {tab.name}
          </Link>
        ))}
      </nav>
    </div>
  );
}
