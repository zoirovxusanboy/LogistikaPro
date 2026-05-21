"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Package, Users, UserCheck, Clock, MapPin } from "lucide-react";
import { dispatcher } from "@/lib/services";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/Badge";
import { formatRelative, formatUZS } from "@/lib/utils";
import { WS_URL } from "@/lib/api";
import type { CourierWithProfile, OrderPublic } from "@/types/api";
import DynamicMap from "@/components/maps/DynamicMap";

const TASHKENT: [number, number] = [41.3111, 69.2797];

export default function DispatcherHome() {
  const [pending, setPending] = useState<OrderPublic[]>([]);
  const [couriersOnline, setCouriersOnline] = useState<CourierWithProfile[]>([]);
  const [pendingActivations, setPendingActivations] = useState<CourierWithProfile[]>([]);
  // courierId -> live override of [lat, lng]
  const [liveLocations, setLiveLocations] = useState<Record<number, [number, number]>>({});

  useEffect(() => {
    const load = () => {
      dispatcher.pendingOrders().then(setPending).catch(() => {});
      dispatcher.listCouriers({ online_only: true }).then(setCouriersOnline).catch(() => {});
      dispatcher.pendingCouriers().then(setPendingActivations).catch(() => {});
    };
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  // WebSocket: real-time courier locations
  useEffect(() => {
    const token = typeof window === "undefined" ? null : localStorage.getItem("logistika.token");
    if (!token) return;
    const ws = new WebSocket(`${WS_URL}?token=${token}`);
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "courier.location" && typeof msg.courier_id === "number") {
          setLiveLocations((prev) => ({ ...prev, [msg.courier_id]: [msg.lat, msg.lng] }));
        }
      } catch {}
    };
    return () => ws.close();
  }, []);

  const courierMarkers = useMemo(
    () =>
      couriersOnline
        .map((c) => {
          const live = liveLocations[c.id];
          const lat = live?.[0] ?? Number(c.courier_profile?.current_latitude);
          const lng = live?.[1] ?? Number(c.courier_profile?.current_longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
          const plate = c.courier_profile?.vehicle_plate;
          const label = `${c.first_name}${plate ? ` · ${plate}` : ""}`;
          const color = c.courier_profile?.availability === "busy" ? "#f59e0b" : "#16a34a";
          return { position: [lat, lng] as [number, number], label, color };
        })
        .filter((m): m is { position: [number, number]; label: string; color: string } => !!m),
    [couriersOnline, liveLocations]
  );

  const mapCenter: [number, number] = courierMarkers[0]?.position ?? TASHKENT;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold">Operatsion markaz</h1>
        <p className="text-text-soft">Yangi buyurtmalar, online kuryerlar va aktivatsiyalar.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Yangi buyurtmalar" value={String(pending.length)} icon={<Clock />} tone="warning" />
        <StatCard label="Online kuryerlar" value={String(couriersOnline.length)} icon={<Users />} tone="success" />
        <StatCard label="Aktivatsiya kutmoqda" value={String(pendingActivations.length)} icon={<UserCheck />} tone="brand" />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-success-500" /> Jonli xarita — online kuryerlar
          </h2>
          <Link href="/dispatcher/couriers" className="link text-sm">Hammasi →</Link>
        </div>
        <DynamicMap center={mapCenter} zoom={12} markers={courierMarkers} height={420} />
        {courierMarkers.length === 0 && (
          <div className="mt-2 text-sm text-text-mute text-center">
            Hozir online kuryer yo'q. Kuryerlar online bo'lganda bu yerda paydo bo'ladi.
          </div>
        )}
        {courierMarkers.length > 0 && (
          <div className="mt-3 flex items-center gap-4 text-xs text-text-soft flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-success-500" /> Bo'sh
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-warning-500" /> Band (buyurtmada)
            </span>
            <span className="text-text-mute">Markerga bosib ism va davlat raqamini ko'ring.</span>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Yangi buyurtmalar</h2>
          <Link href="/dispatcher/orders" className="link text-sm">Hammasi →</Link>
        </div>
        {pending.length === 0 ? (
          <div className="card p-8 text-center text-text-soft">Yangi buyurtma yo'q.</div>
        ) : (
          <div className="grid gap-3">
            {pending.map((o) => (
              <Link key={o.id} href={`/dispatcher/orders/${o.id}`} className="card p-4 flex items-center gap-4 hover:shadow-elevated transition-shadow">
                <div className="h-10 w-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center"><Package className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">{o.title} <span className="text-xs text-text-mute">#{o.code}</span></div>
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

      {pendingActivations.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Aktivatsiya kutmoqda</h2>
            <Link href="/dispatcher/activations" className="link text-sm">Hammasi →</Link>
          </div>
          <div className="grid gap-3">
            {pendingActivations.slice(0, 5).map((c) => (
              <div key={c.id} className="card p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">{c.first_name} {c.last_name || ""}</div>
                  <div className="text-sm text-text-soft">{c.email} · {c.phone_number}</div>
                </div>
                <Link href="/dispatcher/activations" className="badge-warning">Ko'rib chiqish</Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
