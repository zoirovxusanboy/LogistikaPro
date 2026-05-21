"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Truck, Power, Award, MapPin, Wallet, Wifi, WifiOff, ArrowRight } from "lucide-react";
import { courier } from "@/lib/services";
import { StatusBadge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { fixed, formatKm, formatUZS } from "@/lib/utils";
import { useCourierGps } from "@/hooks/useCourierGps";
import type { CourierStats, OrderPublic } from "@/types/api";

export default function CourierDashboard() {
  const { toast } = useToast();
  const [stats, setStats] = useState<CourierStats | null>(null);
  const [orders, setOrders] = useState<OrderPublic[] | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    courier.myStats().then(setStats).catch(() => {});
    courier.listActive().then(setOrders).catch(() => setOrders([]));
  }, []);

  useEffect(() => {
    reload();
    const id = setInterval(reload, 20000);
    return () => clearInterval(id);
  }, [reload]);

  const online = stats?.availability === "online" || stats?.availability === "busy";
  useCourierGps(online);

  async function toggleOnline() {
    if (!stats) return;
    setBusy(true);
    try {
      await courier.setAvailability(!online);
      toast({
        variant: "success",
        title: !online ? "Endi onlinesiz" : "Offline rejim",
        body: !online ? "Yangi buyurtmalar tushishi mumkin" : "Buyurtmalar tushmaydi",
      });
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: msg });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 animate-fadeIn">
      <OnlineHero online={online} busy={busy} onToggle={toggleOnline} availability={stats?.availability} />

      <div className="grid grid-cols-2 gap-3">
        <Tile icon={<Truck className="h-5 w-5" />} label="Bugun" value={String(stats?.today_deliveries ?? 0)} hint="yetkazma" tone="brand" />
        <Tile icon={<Wallet className="h-5 w-5" />} label="Bugungi daromad" value={formatUZS(stats?.today_earnings ?? 0)} tone="success" />
        <Tile icon={<MapPin className="h-5 w-5" />} label="Jami masofa" value={formatKm(stats?.total_distance_km ?? 0)} tone="warning" />
        <Tile icon={<Award className="h-5 w-5" />} label="Reyting" value={stats ? fixed(stats.rating, 2) : "—"} tone="brand" />
      </div>

      <section>
        <div className="flex items-end justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold leading-tight">Aktiv buyurtmalar</h2>
            <div className="text-xs text-text-mute">
              {orders?.length ?? 0} ta — bosib batafsil ko'rishingiz mumkin
            </div>
          </div>
          <Link href="/courier/history" className="link text-sm">Tarix →</Link>
        </div>

        {orders === null ? (
          <div className="card p-8 text-center text-text-soft">Yuklanmoqda…</div>
        ) : orders.length === 0 ? (
          <EmptyOrders online={!!online} />
        ) : (
          <div className="grid gap-3">
            {orders.map((o) => <ActiveOrder key={o.id} order={o} />)}
          </div>
        )}
      </section>
    </div>
  );
}

function OnlineHero({
  online,
  busy,
  onToggle,
  availability,
}: {
  online: boolean | undefined;
  busy: boolean;
  onToggle: () => void;
  availability?: string;
}) {
  const isBusy = availability === "busy";
  const bg = online
    ? "from-emerald-500 via-emerald-600 to-teal-600"
    : "from-slate-700 via-slate-800 to-slate-900";

  return (
    <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${bg} text-white p-5 lg:p-6 shadow-elevated`}>
      <div className="relative z-10 flex items-center gap-4">
        <button
          onClick={onToggle}
          disabled={busy}
          className={`h-20 w-20 lg:h-24 lg:w-24 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-elevated ${
            online ? "bg-white text-emerald-600" : "bg-white/15 text-white border-2 border-white/40"
          }`}
        >
          <Power className="h-10 w-10" strokeWidth={2.4} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-sm text-white/80">
            {online ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
            {online ? (isBusy ? "Buyurtmada" : "Online") : "Offline"}
          </div>
          <div className="text-2xl lg:text-3xl font-bold leading-tight mt-0.5">
            {online ? (isBusy ? "Yetkazmoqdasiz" : "Tayyor!") : "Boshlash"}
          </div>
          <p className="text-sm text-white/85 mt-1">
            {online
              ? "GPS yuborilmoqda. Yangi buyurtma tushganda bildirishnoma keladi."
              : "Tugmani bosing — yangi buyurtmalar tushadi."}
          </p>
        </div>
      </div>
      <div className="absolute -right-6 -bottom-6 opacity-10 pointer-events-none">
        <Truck className="h-44 w-44" strokeWidth={1.2} />
      </div>
    </div>
  );
}

function Tile({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone: "brand" | "success" | "warning";
}) {
  const cls = {
    brand: "from-brand-500 to-accent-500",
    success: "from-emerald-500 to-emerald-600",
    warning: "from-amber-500 to-orange-500",
  }[tone];
  return (
    <div className="card p-4">
      <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${cls} text-white flex items-center justify-center mb-2`}>
        {icon}
      </div>
      <div className="text-xs text-text-mute">{label}</div>
      <div className="text-lg font-bold truncate leading-tight">{value}</div>
      {hint && <div className="text-[11px] text-text-mute">{hint}</div>}
    </div>
  );
}

function ActiveOrder({ order }: { order: OrderPublic }) {
  return (
    <Link
      href={`/courier/orders/${order.id}`}
      className="card p-5 block active:scale-[0.99] hover:shadow-elevated transition-all"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="font-bold text-lg truncate">{order.title}</div>
          <div className="text-xs text-text-mute">#{order.code}</div>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <div className="space-y-1.5 text-sm">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-success-500 shrink-0" />
          <span className="truncate">{order.pickup_address}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-danger-500 shrink-0" />
          <span className="truncate">{order.dropoff_address}</span>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <span className="text-text-soft text-sm">{formatKm(order.distance_km)}</span>
        <span className="font-bold text-lg text-brand-700 inline-flex items-center gap-1">
          {formatUZS(order.total_price)} <ArrowRight className="h-4 w-4 text-text-mute" />
        </span>
      </div>
    </Link>
  );
}

function EmptyOrders({ online }: { online: boolean }) {
  return (
    <div className="card p-10 text-center">
      <div className="h-16 w-16 rounded-3xl bg-surface-2 text-text-mute flex items-center justify-center mx-auto mb-4">
        <Truck className="h-8 w-8" />
      </div>
      <div className="font-semibold">Hozircha buyurtma yo'q</div>
      <div className="text-sm text-text-soft mt-1 max-w-xs mx-auto">
        {online
          ? "Sizga eng yaqin buyurtma kelganda shu yerda chiqadi va telefonga ovoz ham keladi."
          : "Online tugmasini bosing — buyurtmalar tushishi uchun siz online bo'lishingiz kerak."}
      </div>
    </div>
  );
}
