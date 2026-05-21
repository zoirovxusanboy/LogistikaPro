"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { dispatcher } from "@/lib/services";
import { StatusBadge } from "@/components/ui/Badge";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { formatRelative, formatUZS } from "@/lib/utils";
import type { OrderPublic, OrderStatus } from "@/types/api";

const FILTERS: { key: OrderStatus | "all"; label: string }[] = [
  { key: "all", label: "Barchasi" },
  { key: "pending", label: "Yangi" },
  { key: "assigned", label: "Biriktirilgan" },
  { key: "in_progress", label: "Yo'lda" },
  { key: "completed", label: "Yakunlangan" },
];

export default function DispatcherOrdersPage() {
  const [orders, setOrders] = useState<OrderPublic[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");

  useEffect(() => {
    dispatcher
      .listOrders(filter === "all" ? undefined : filter)
      .then(setOrders)
      .catch(() => setOrders([]));
  }, [filter]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Barcha buyurtmalar</h1>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${
              filter === f.key ? "bg-brand-600 text-white" : "bg-surface-2 text-text-soft hover:bg-border"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {orders === null ? (
        <FullPageSpinner />
      ) : orders.length === 0 ? (
        <div className="card p-10 text-center text-text-soft">Hech narsa yo'q</div>
      ) : (
        <div className="grid gap-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/dispatcher/orders/${o.id}`} className="card p-4 flex items-center gap-4 hover:shadow-elevated transition-shadow">
              <div className="h-10 w-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
                <Package className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{o.title} <span className="text-xs text-text-mute">#{o.code}</span></div>
                <div className="text-sm text-text-soft truncate">{o.pickup_address} → {o.dropoff_address}</div>
                <div className="text-xs text-text-mute">{formatRelative(o.created_at)}</div>
              </div>
              <div className="text-right space-y-1">
                <StatusBadge status={o.status} />
                <div className="text-sm font-semibold">{formatUZS(o.total_price)}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
