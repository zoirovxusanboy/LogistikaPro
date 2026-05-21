"use client";

import { useEffect, useState } from "react";
import { Phone, Truck } from "lucide-react";
import { dispatcher } from "@/lib/services";
import { Badge } from "@/components/ui/Badge";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { formatKm, formatRelative, formatUZS } from "@/lib/utils";
import type { CourierWithProfile } from "@/types/api";

const TABS = [
  { key: "all", label: "Barchasi" },
  { key: "approved", label: "Tasdiqlangan" },
  { key: "online", label: "Online" },
];

export default function DispatcherCouriersPage() {
  const [couriers, setCouriers] = useState<CourierWithProfile[] | null>(null);
  const [tab, setTab] = useState<string>("all");

  useEffect(() => {
    const params: { status?: string; online_only?: boolean } = {};
    if (tab === "approved") params.status = "approved";
    if (tab === "online") params.online_only = true;
    dispatcher.listCouriers(params).then(setCouriers).catch(() => setCouriers([]));
  }, [tab]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Kuryerlar</h1>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-surface-2 text-text-soft hover:bg-border"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {couriers === null ? (
        <FullPageSpinner />
      ) : couriers.length === 0 ? (
        <div className="card p-10 text-center text-text-soft">Hech narsa yo'q</div>
      ) : (
        <div className="grid gap-3">
          {couriers.map((c) => {
            const p = c.courier_profile;
            const tone =
              p?.availability === "online" ? "success" :
              p?.availability === "busy" ? "warning" : "mute";
            return (
              <div key={c.id} className="card p-4 flex items-center gap-4">
                <div className="h-11 w-11 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">
                  {c.first_name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold flex items-center gap-2">
                    {c.first_name} {c.last_name || ""}
                    <Badge variant={tone as "success" | "warning" | "mute"}>{p?.availability ?? "—"}</Badge>
                  </div>
                  <div className="text-sm text-text-soft flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone_number || "—"}</span>
                    {p?.vehicle_plate && <span className="flex items-center gap-1"><Truck className="h-3 w-3" /> {p.vehicle_plate}</span>}
                  </div>
                </div>
                <div className="text-right text-xs text-text-mute space-y-0.5">
                  <div>Yetkazma: <span className="font-semibold text-text">{p?.total_deliveries ?? 0}</span></div>
                  <div>Daromad: <span className="font-semibold text-text">{formatUZS(p?.total_earnings ?? 0)}</span></div>
                  <div>{formatKm(p?.total_distance_km ?? 0)}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
