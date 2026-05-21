"use client";

import { useEffect, useState } from "react";
import { admin } from "@/lib/services";
import { StatCard } from "@/components/ui/StatCard";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { fixed, formatKm, formatUZS, toNum } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import type { StatsResponse } from "@/types/api";

const PERIODS: { key: "today" | "week" | "month" | "all"; label: string }[] = [
  { key: "today", label: "Bugun" },
  { key: "week", label: "Hafta" },
  { key: "month", label: "Oy" },
  { key: "all", label: "Hammasi" },
];

export default function AdminStatsPage() {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [period, setPeriod] = useState<"today" | "week" | "month" | "all">("week");

  useEffect(() => {
    admin.stats(period).then(setData).catch(() => {});
  }, [period]);

  if (!data) return <FullPageSpinner />;
  const s = data.summary;
  const chartData = data.couriers.slice(0, 12).map((c) => ({
    name: c.courier_name.split(" ")[0],
    daromad: toNum(c.total_earnings),
    yetkazma: c.completed_orders,
  }));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Statistika</h1>
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium ${
                period === p.key ? "bg-brand-600 text-white" : "bg-surface-2 text-text-soft hover:bg-border"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Buyurtmalar" value={String(s.total_orders)} tone="brand" />
        <StatCard label="Yakunlangan" value={String(s.completed_orders)} tone="success" />
        <StatCard label="Daromad" value={formatUZS(s.total_revenue)} tone="success" />
        <StatCard label="Masofa" value={formatKm(s.total_distance_km)} tone="warning" />
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-3">Top kuryerlar — daromad</h3>
        <div style={{ width: "100%", height: 320 }}>
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(v: number) => formatUZS(v)} />
              <Bar dataKey="daromad" fill="#4f46e5" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-3">Kuryer tafsilotlari</h3>
        <div className="card p-0 overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-surface-2 text-text-soft text-xs uppercase">
              <tr>
                <th className="text-left p-3">Kuryer</th>
                <th className="text-left p-3">Email</th>
                <th className="text-right p-3">Yakun.</th>
                <th className="text-right p-3">Jami</th>
                <th className="text-right p-3">Masofa</th>
                <th className="text-right p-3">Daromad</th>
                <th className="text-right p-3">Reyting</th>
              </tr>
            </thead>
            <tbody>
              {data.couriers.map((c) => (
                <tr key={c.courier_id} className="border-t border-border">
                  <td className="p-3 font-medium">{c.courier_name}</td>
                  <td className="p-3 text-text-soft">{c.email}</td>
                  <td className="p-3 text-right">{c.completed_orders}</td>
                  <td className="p-3 text-right">{c.total_orders}</td>
                  <td className="p-3 text-right">{formatKm(c.total_distance_km)}</td>
                  <td className="p-3 text-right font-semibold">{formatUZS(c.total_earnings)}</td>
                  <td className="p-3 text-right">{fixed(c.rating, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
