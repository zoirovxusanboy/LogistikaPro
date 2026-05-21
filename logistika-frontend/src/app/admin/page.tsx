"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, Truck, Package, Wallet, MapPin, Clock, CheckCircle2, XCircle } from "lucide-react";
import { admin } from "@/lib/services";
import { StatCard } from "@/components/ui/StatCard";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { fixed, formatKm, formatUZS } from "@/lib/utils";
import type { StatsResponse } from "@/types/api";

export default function AdminDashboard() {
  const [data, setData] = useState<StatsResponse | null>(null);

  useEffect(() => {
    admin.stats("all").then(setData).catch(() => {});
    const id = setInterval(() => admin.stats("all").then(setData).catch(() => {}), 30000);
    return () => clearInterval(id);
  }, []);

  if (!data) return <FullPageSpinner />;
  const s = data.summary;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-text-soft">Tizim ko'rsatkichlari real vaqtda.</p>
        </div>
        <Link href="/admin/stats" className="link text-sm">Batafsil statistika →</Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Jami foydalanuvchilar" value={String(s.total_users)} icon={<Users />} tone="brand" />
        <StatCard label="Kuryerlar" value={String(s.total_couriers)} icon={<Truck />} tone="success" />
        <StatCard label="Yangi buyurtmalar" value={String(s.pending_orders)} icon={<Clock />} tone="warning" />
        <StatCard label="Jami daromad" value={formatUZS(s.total_revenue)} icon={<Wallet />} tone="success" />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Yo'lda" value={String(s.in_progress_orders)} icon={<Package />} tone="brand" />
        <StatCard label="Yakunlangan" value={String(s.completed_orders)} icon={<CheckCircle2 />} tone="success" />
        <StatCard label="Bekor qilingan" value={String(s.cancelled_orders)} icon={<XCircle />} tone="danger" />
        <StatCard label="Jami masofa" value={formatKm(s.total_distance_km)} icon={<MapPin />} tone="warning" />
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">Eng yaxshi kuryerlar</h2>
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-text-soft text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left p-3">Ism</th>
                <th className="text-right p-3">Yetkazma</th>
                <th className="text-right p-3">Masofa</th>
                <th className="text-right p-3">Daromad</th>
                <th className="text-right p-3">Reyting</th>
              </tr>
            </thead>
            <tbody>
              {data.couriers.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-text-mute">Hech narsa yo'q</td></tr>
              ) : (
                data.couriers.slice(0, 10).map((c) => (
                  <tr key={c.courier_id} className="border-t border-border">
                    <td className="p-3">
                      <div className="font-medium">{c.courier_name}</div>
                      <div className="text-xs text-text-mute">{c.email}</div>
                    </td>
                    <td className="p-3 text-right font-medium">{c.completed_orders}/{c.total_orders}</td>
                    <td className="p-3 text-right">{formatKm(c.total_distance_km)}</td>
                    <td className="p-3 text-right font-semibold">{formatUZS(c.total_earnings)}</td>
                    <td className="p-3 text-right">{fixed(c.rating, 2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
