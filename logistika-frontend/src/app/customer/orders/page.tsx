"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { customer } from "@/lib/services";
import { StatusBadge } from "@/components/ui/Badge";
import { FullPageSpinner, EmptyState } from "@/components/ui/Spinner";
import { formatRelative, formatUZS } from "@/lib/utils";
import type { OrderPublic, OrderStatus } from "@/types/api";

const FILTERS: { key: OrderStatus | "all"; label: string }[] = [
  { key: "all", label: "Barchasi" },
  { key: "pending", label: "Yangi" },
  { key: "in_progress", label: "Yo'lda" },
  { key: "completed", label: "Yakunlangan" },
  { key: "cancelled", label: "Bekor qilingan" },
];

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<OrderPublic[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");

  useEffect(() => {
    customer
      .listOrders(filter === "all" ? undefined : filter)
      .then(setOrders)
      .catch(() => setOrders([]));
  }, [filter]);

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold">Buyurtmalarim</h1>
        <p className="text-text-soft">Tarix va aktiv buyurtmalar.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
              filter === f.key
                ? "bg-brand-600 text-white"
                : "bg-surface-2 text-text-soft hover:bg-border"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {orders === null ? (
        <FullPageSpinner />
      ) : orders.length === 0 ? (
        <EmptyState title="Hech narsa topilmadi" />
      ) : (
        <div className="grid gap-3 stagger">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/customer/orders/${o.id}`}
              className="card p-4 flex items-center gap-4 lift"
            >
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-white flex items-center justify-center shrink-0 shadow-card">
                <Package className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold truncate">{o.title}</span>
                  <span className="text-xs text-text-mute">#{o.code}</span>
                </div>
                <div className="text-sm text-text-soft truncate">
                  {o.pickup_address} → {o.dropoff_address}
                </div>
                <div className="text-xs text-text-mute mt-0.5">{formatRelative(o.created_at)}</div>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <StatusBadge status={o.status} />
                <div className="text-sm font-semibold">{formatUZS(Number(o.total_price))}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
