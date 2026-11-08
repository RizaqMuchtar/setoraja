"use client";

import { 
  Recycle, 
  Users, 
  AlertTriangle, 
  TrendingUp, 
  ArrowRight,
  Package,
  Clock
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboardPage() {
  // Dummy data for MVP stats
  const stats = [
    { 
      name: "Sampah Terkumpul (Bulan Ini)", 
      value: "2,845 kg", 
      icon: Recycle, 
      color: "bg-blue-50 text-blue-700",
      trend: "+12.5% vs bulan lalu" 
    },
    { 
      name: "Total Warga Aktif", 
      value: "156", 
      icon: Users, 
      color: "bg-green-50 text-green-700",
      trend: "+3 warga baru" 
    },
    { 
      name: "Peringatan Stok Hadiah", 
      value: "3", 
      icon: AlertTriangle, 
      color: "bg-amber-50 text-amber-700",
      trend: "Barang di bawah 3 unit" 
    },
  ];

  const recentActivities = [
    { id: 1, user: "Budi Santoso", action: "Input Setoran", target: "2.5 kg Plastik", time: "5 menit lalu", icon: Recycle },
    { id: 2, user: "Siti Nurhaliza", action: "Tukar Hadiah", target: "Minyak Goreng 1L", time: "1 jam lalu", icon: GiftIcon },
    { id: 3, user: "Admin RW06", action: "Update Stok", target: "Beras Premium 5kg", time: "2 jam lalu", icon: Package },
    { id: 4, user: "Agus Pratama", action: "Input Setoran", target: "5.0 kg Kardus", time: "3 jam lalu", icon: Recycle },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Ringkasan Operasional</h2>
          <p className="text-sm text-gray-500 text-left">Selamat datang kembali, Petugas RW06.</p>
        </div>
        <div className="flex space-x-3">
          <Link 
            href="/admin/deposits/new"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
            Input Setoran
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((item) => (
          <div key={item.name} className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
            <div className="p-5">
              <div className="flex items-center">
                <div className={`flex-shrink-0 rounded-md p-3 ${item.color}`}>
                  <item.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate text-left">{item.name}</dt>
                    <dd>
                      <div className="text-lg font-bold text-gray-900 text-left">{item.value}</div>
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="font-medium text-green-700">{item.trend}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Weekly Chart Placeholder */}
        <div className="bg-white shadow rounded-lg border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Grafik Setoran Mingguan</h3>
            <span className="text-xs text-gray-500">7 Hari Terakhir</span>
          </div>
          <div className="h-64 bg-gray-50 rounded-lg flex items-end justify-around px-4 pb-2">
            {[40, 70, 45, 90, 65, 80, 55].map((height, i) => (
              <div key={i} className="w-8 bg-green-500 rounded-t-sm" style={{ height: `${height}%` }}></div>
            ))}
          </div>
          <div className="flex justify-around mt-2 text-xs text-gray-500">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(day => <span key={day}>{day}</span>)}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">Aktivitas Terakhir</h3>
            <Link href="/admin/reports" className="text-sm text-green-600 hover:text-green-700 font-medium flex items-center">
              Lihat Semua <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>
          <ul className="divide-y divide-gray-100">
            {recentActivities.map((activity) => (
              <li key={activity.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <activity.icon className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate text-left">
                      {activity.user}
                    </p>
                    <p className="text-sm text-gray-500 text-left">
                      {activity.action}: <span className="font-medium">{activity.target}</span>
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-xs text-gray-400 flex items-center">
                    <Clock size={12} className="mr-1" />
                    {activity.time}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// Dummy Icons for missing ones
function PlusIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
  )
}

function GiftIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect width="20" height="5" x="2" y="7"/><line x1="12" x2="12" y1="22" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>
  )
}
