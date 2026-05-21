"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Package, Clock, CheckCircle2, ArrowRight, Truck,
  MapPin, Sparkles, Navigation, Wallet,
} from "lucide-react";
import { customer } from "@/lib/services";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/store/auth";
import { formatRelative, formatUZS } from "@/lib/utils";
import type { OrderPublic } from "@/types/api";

const ACTIVE_STATUSES = ["pending", "assigned", "picked_up", "in_progress", "delivered"];

function greeting(name: string): string {
  const h = new Date().getHours();
  if (h < 6) return `Tunlik salom, ${name}!`;
  if (h < 12) return `Xayrli tong, ${name}!`;
  if (h < 18) return `Xayrli kun, ${name}!`;
  return `Xayrli kech, ${name}!`;
}

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderPublic[] | null>(null);

  useEffect(() => {
    customer.listOrders().then(setOrders).catch(() => setOrders([]));
    const id = setInterval(() => customer.listOrders().then(setOrders).catch(() => {}), 20000);
    return () => clearInterval(id);
  }, []);

  const { active, completed, totalSpent } = useMemo(() => {
    const list = orders ?? [];
    const active = list.filter((o) => ACTIVE_STATUSES.includes(o.status));
    const completed = list.filter((o) => o.status === "completed");
    const totalSpent = completed.reduce((sum, o) => sum + Number(o.total_price || 0), 0);
    return { active, completed, totalSpent };
  }, [orders]);

  if (orders === null) return <FullPageSpinner />;

  return (
    <>
      <div className="space-y-6">
        <Hero name={user?.first_name || "do'st"} activeCount={active.length} />

        <QuickActions />

        {active.length > 0 && (
          <section>
            <SectionHeader
              title="Aktiv buyurtmalar"
              hint={`${active.length} ta — real vaqtda kuzatib boring`}
              icon={<span className="live-dot" />}
            />
            <div className="grid gap-3 stagger">
              {active.map((o) => <ActiveOrderCard key={o.id} order={o} />)}
            </div>
          </section>
        )}

        <section className="grid grid-cols-2 gap-3 stagger">
          <MiniStat icon={<CheckCircle2 className="h-5 w-5" />} label="Yetkazilgan" value={String(completed.length)} hint="buyurtma" tone="success" />
          <MiniStat icon={<Wallet className="h-5 w-5" />} label="Jami sarflangan" value={formatUZS(totalSpent)} tone="brand" />
        </section>

        {completed.length > 0 && (
          <section>
            <SectionHeader title="So'nggi yakunlanganlar" link={{ href: "/customer/orders", label: "Hammasi" }} />
            <div className="card p-2 stagger">
              {completed.slice(0, 4).map((o) => <CompletedRow key={o.id} order={o} />)}
            </div>
          </section>
        )}

        {orders.length === 0 && <EmptyHero />}
      </div>

      {/* Mobile FAB — pastki nav ustida */}
      <Link
        href="/customer/new-order"
        className="lg:hidden fixed right-4 z-40 h-14 w-14 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-elevated flex items-center justify-center active:scale-90 transition-transform animate-floaty"
        style={{ bottom: "calc(72px + env(safe-area-inset-bottom, 0px))" }}
        aria-label="Yangi buyurtma"
      >
        <Plus className="h-7 w-7" strokeWidth={2.6} />
      </Link>
    </>
  );
}

function Hero({ name, activeCount }: { name: string; activeCount: number }) {
  return (
    <div className="relative overflow-hidden rounded-3xl text-white p-6 lg:p-8 shadow-elevated bg-gradient-to-br from-brand-600 via-brand-700 to-accent-600 bg-gradient-animated animate-bounceIn">
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-end gap-5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-white/85 text-sm">
            <Sparkles className="h-4 w-4" />
            {activeCount > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="live-dot live-dot--warning" />
                {activeCount} ta aktiv buyurtma
              </span>
            ) : (
              "Tezkor yetkazib berish"
            )}
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold mt-2 leading-tight tracking-tight">{greeting(name)}</h1>
          <p className="text-white/85 mt-1.5 max-w-md text-sm lg:text-base">
            Xaritadan ikki nuqta tanlang — siz uchun eng yaqin kuryer keladi.
          </p>
          <Link href="/customer/new-order" className="inline-flex mt-5">
            <button className="group inline-flex items-center gap-2 bg-white text-brand-700 font-semibold px-5 py-3 rounded-2xl hover:bg-white/90 active:scale-[0.97] transition-all shadow-lg">
              <Plus className="h-5 w-5" /> Yangi buyurtma
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </Link>
        </div>

        <div className="hidden sm:block relative">
          <div className="absolute inset-0 bg-white/10 blur-2xl rounded-full" />
          <div className="relative h-28 w-28 rounded-3xl bg-white/15 backdrop-blur flex items-center justify-center animate-floaty">
            <Truck className="h-14 w-14 text-white" strokeWidth={1.4} />
          </div>
        </div>
      </div>
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle at 90% 10%, white 1.2px, transparent 1.2px)",
          backgroundSize: "26px 26px",
        }}
      />
    </div>
  );
}

function QuickActions() {
  const items = [
    {
      href: "/customer/new-order",
      label: "Buyurtma berish",
      hint: "Yangi yetkazma",
      icon: <Navigation className="h-5 w-5" />,
      tone: "from-brand-500 to-accent-500",
    },
    {
      href: "/customer/orders",
      label: "Buyurtmalarim",
      hint: "Tarix va kuzatuv",
      icon: <Package className="h-5 w-5" />,
      tone: "from-emerald-500 to-teal-600",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 stagger">
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className="card p-4 flex items-center gap-3 lift group"
        >
          <div className={`h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-card bg-gradient-to-br ${it.tone}`}>
            {it.icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold leading-tight">{it.label}</div>
            <div className="text-xs text-text-mute mt-0.5">{it.hint}</div>
          </div>
          <ArrowRight className="h-4 w-4 text-text-mute opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
        </Link>
      ))}
    </div>
  );
}

function SectionHeader({
  title,
  hint,
  icon,
  link,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex items-end justify-between mb-3">
      <div>
        <h2 className="text-lg font-bold leading-tight inline-flex items-center gap-2">
          {icon} {title}
        </h2>
        {hint && <div className="text-xs text-text-mute mt-0.5">{hint}</div>}
      </div>
      {link && (
        <Link href={link.href} className="text-sm link inline-flex items-center gap-1 group">
          {link.label}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function MiniStat({
  icon, label, value, hint, tone,
}: {
  icon: React.ReactNode; label: string; value: string; hint?: string;
  tone: "brand" | "success";
}) {
  const cls = tone === "success" ? "from-emerald-500 to-teal-600" : "from-brand-500 to-accent-500";
  return (
    <div className="card p-4 lift">
      <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${cls} text-white flex items-center justify-center mb-2 shadow-card`}>
        {icon}
      </div>
      <div className="text-xs text-text-mute">{label}</div>
      <div className="text-lg font-extrabold leading-tight truncate tracking-tight">{value}</div>
      {hint && <div className="text-[11px] text-text-mute">{hint}</div>}
    </div>
  );
}

function ActiveOrderCard({ order }: { order: OrderPublic }) {
  const stages = [
    { key: "pending", label: "Yangi" },
    { key: "assigned", label: "Biriktirildi" },
    { key: "picked_up", label: "Yuk olindi" },
    { key: "in_progress", label: "Yo'lda" },
    { key: "delivered", label: "Yetkazildi" },
  ];
  const currentIdx = Math.max(0, stages.findIndex((s) => s.key === order.status));
  const isLive = order.status === "in_progress" || order.status === "picked_up";

  return (
    <Link
      href={`/customer/orders/${order.id}`}
      className="card p-5 lift block relative overflow-hidden"
    >
      {isLive && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-500 via-accent-500 to-brand-500 bg-gradient-animated" />
      )}
      <div className="flex items-start gap-3 mb-4">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-white flex items-center justify-center shrink-0 shadow-card">
          <Package className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="font-bold truncate">{order.title}</div>
            <span className="text-[11px] text-text-mute font-mono">#{order.code}</span>
          </div>
          <div className="text-sm text-text-soft truncate flex items-center gap-1.5 mt-1">
            <MapPin className="h-3.5 w-3.5 text-success-500 shrink-0" /> {order.pickup_address}
          </div>
          <div className="text-sm text-text-soft truncate flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-danger-500 shrink-0" /> {order.dropoff_address}
          </div>
        </div>
        <div className="text-right shrink-0">
          <StatusBadge status={order.status} />
          <div className="text-base font-extrabold mt-1 tracking-tight">{formatUZS(order.total_price)}</div>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {stages.map((s, i) => (
          <span
            key={s.key}
            className={`h-1.5 flex-1 rounded-full transition-all ${
              i <= currentIdx
                ? "bg-gradient-to-r from-brand-500 to-accent-500"
                : "bg-surface-2"
            }`}
          />
        ))}
      </div>
      <div className="mt-2 text-xs flex items-center justify-between">
        <span className="font-medium text-brand-700 inline-flex items-center gap-1.5">
          {isLive && <span className="live-dot live-dot--brand" />} {stages[currentIdx]?.label}
        </span>
        <span className="text-text-mute inline-flex items-center gap-1">
          <Clock className="h-3 w-3" /> {formatRelative(order.created_at)}
        </span>
      </div>
    </Link>
  );
}

function CompletedRow({ order }: { order: OrderPublic }) {
  return (
    <Link
      href={`/customer/orders/${order.id}`}
      className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-2 transition-colors"
    >
      <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-card">
        <CheckCircle2 className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{order.title}</div>
        <div className="text-[11px] text-text-mute truncate">{formatRelative(order.completed_at || order.created_at)}</div>
      </div>
      <div className="text-sm font-bold shrink-0 tracking-tight">{formatUZS(order.total_price)}</div>
    </Link>
  );
}

function EmptyHero() {
  return (
    <div className="card p-10 text-center animate-bounceIn">
      <div className="h-16 w-16 rounded-3xl bg-gradient-to-br from-brand-500 to-accent-500 text-white flex items-center justify-center mx-auto mb-4 shadow-elevated animate-floaty">
        <Package className="h-8 w-8" />
      </div>
      <div className="font-bold text-lg">Hozircha buyurtma yo'q</div>
      <div className="text-sm text-text-soft mt-1 max-w-sm mx-auto">
        Birinchi buyurtmangizni qiling — eng yaqin kuryer va eng qisqa yo'l bilan tezda yetkazamiz.
      </div>
      <Link href="/customer/new-order" className="inline-flex mt-5">
        <Button size="lg"><Plus className="h-5 w-5" /> Boshlash</Button>
      </Link>
    </div>
  );
}
