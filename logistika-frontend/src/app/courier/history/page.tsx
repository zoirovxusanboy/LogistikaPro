"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { courier } from "@/lib/services";
import { StatusBadge } from "@/components/ui/Badge";
import { FullPageSpinner, EmptyState } from "@/components/ui/Spinner";
import { formatKm, formatUZS, formatRelative } from "@/lib/utils";
import type { OrderPublic } from "@/types/api";

export default function CourierHistoryPage() {
  const [orders, setOrders] = useState<OrderPublic[] | null>(null);

  useEffect(() => {
    courier.listHistory().then(setOrders).catch(() => setOrders([]));
  }, []);

  if (orders === null) return <FullPageSpinner />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Tarix</h1>
        <p className="text-text-soft">So'nggi yakunlangan buyurtmalar.</p>
      </div>

      {orders.length === 0 ? (
        <EmptyState title="Hozircha tarix yo'q" />
      ) : (
        <div className="grid gap-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/courier/orders/${o.id}`}
              className="card p-4 flex items-center gap-4 hover:shadow-elevated transition-shadow"
            >
              <div className="h-10 w-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                <Package className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{o.title} <span className="text-xs text-text-mute">#{o.code}</span></div>
                <div className="text-xs text-text-mute">{formatRelative(o.completed_at || o.created_at)} · {formatKm(o.distance_km)}</div>
              </div>
              <div className="text-right">
                <StatusBadge status={o.status} />
                <div className="text-sm font-semibold mt-1">{formatUZS(o.total_price)}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
