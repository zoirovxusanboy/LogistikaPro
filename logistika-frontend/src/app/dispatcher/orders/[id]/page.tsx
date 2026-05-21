"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, MapPin, Truck, Phone, Star, UserCheck } from "lucide-react";
import { dispatcher } from "@/lib/services";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { ApiError, WS_URL } from "@/lib/api";
import { fixed, formatKm, formatRelative, formatUZS, formatDateTime } from "@/lib/utils";
import type { NearestCourier, OrderDetail } from "@/types/api";
import DynamicMap from "@/components/maps/DynamicMap";

export default function DispatcherOrderDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderId = parseInt(params.id, 10);
  const { toast } = useToast();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [nearest, setNearest] = useState<NearestCourier[]>([]);
  const [courierLive, setCourierLive] = useState<{ lat: number; lng: number } | null>(null);
  const [busyCourier, setBusyCourier] = useState<number | null>(null);

  const reload = useCallback(() => {
    dispatcher.getOrder(orderId).then(setOrder).catch(() => {});
    dispatcher.nearestCouriers(orderId).then(setNearest).catch(() => setNearest([]));
  }, [orderId]);

  useEffect(() => {
    reload();
    const id = setInterval(reload, 12000);
    return () => clearInterval(id);
  }, [reload]);

  useEffect(() => {
    const token = localStorage.getItem("logistika.token");
    if (!token) return;
    const ws = new WebSocket(`${WS_URL}?token=${token}`);
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "courier.location" && msg.order_id === orderId) {
          setCourierLive({ lat: msg.lat, lng: msg.lng });
        }
        if ((msg.type === "order.status" || msg.type === "order.assigned" || msg.type === "order.updated") && msg.order_id === orderId) {
          reload();
        }
      } catch {}
    };
    return () => ws.close();
  }, [orderId, reload]);

  if (!order) return <FullPageSpinner />;

  const markers: { position: [number, number]; label?: string; color?: string }[] = [
    { position: [Number(order.pickup_lat), Number(order.pickup_lng)], label: "Olib ketish", color: "#16a34a" },
    { position: [Number(order.dropoff_lat), Number(order.dropoff_lng)], label: "Yetkazish", color: "#dc2626" },
  ];
  if (courierLive) markers.push({ position: [courierLive.lat, courierLive.lng], label: "Biriktirilgan kuryer", color: "#4f46e5" });
  nearest.forEach((c) =>
    markers.push({
      position: [c.current_lat, c.current_lng],
      label: `${c.full_name} · ${formatKm(c.distance_km)}${c.vehicle_plate ? ` · ${c.vehicle_plate}` : ""}`,
      color: c.availability === "busy" ? "#f59e0b" : "#0891b2",
    })
  );

  async function assign(courierId: number) {
    setBusyCourier(courierId);
    try {
      await dispatcher.assign(order!.id, courierId);
      toast({ variant: "success", title: "Kuryer biriktirildi" });
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Biriktirib bo'lmadi", body: msg });
    } finally {
      setBusyCourier(null);
    }
  }

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 rounded-lg hover:bg-surface-2"><ArrowLeft className="h-5 w-5" /></button>
        <div className="flex-1">
          <div className="text-sm text-text-mute">#{order.code}</div>
          <h1 className="text-2xl font-bold">{order.title}</h1>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <DynamicMap
        center={[Number(order.pickup_lat), Number(order.pickup_lng)]}
        markers={markers}
        routeGeometry={order.route_geometry}
        height={400}
      />

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5 space-y-2">
          <h3 className="font-semibold">Buyurtma tafsiloti</h3>
          <Row icon={<MapPin className="h-4 w-4 text-success-500" />} label="Olib ketish" value={order.pickup_address} />
          <Row icon={<MapPin className="h-4 w-4 text-danger-500" />} label="Yetkazish" value={order.dropoff_address} />
          <Row label="Yuk" value={`${order.weight_kg} kg`} />
          {order.receiver_name && <Row icon={<UserCheck className="h-4 w-4" />} label="Qabul qiluvchi" value={order.receiver_name} />}
          {order.receiver_phone && <Row icon={<Phone className="h-4 w-4" />} label="Tel" value={order.receiver_phone} />}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
            <div><div className="text-xs text-text-mute">Masofa</div><div className="font-semibold">{formatKm(order.distance_km)}</div></div>
            <div><div className="text-xs text-text-mute">Vaqt</div><div className="font-semibold">{order.duration_min} daq</div></div>
            <div><div className="text-xs text-text-mute">Narx</div><div className="font-semibold">{formatUZS(order.total_price)}</div></div>
          </div>
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="font-semibold flex items-center gap-2"><Truck className="h-4 w-4" /> Eng yaqin kuryerlar</h3>
          {order.courier_id && (
            <div className="badge-success">Allaqachon biriktirilgan</div>
          )}
          {nearest.length === 0 ? (
            <div className="text-sm text-text-mute">Online kuryerlar yo'q.</div>
          ) : (
            <div className="space-y-2">
              {nearest.map((c) => (
                <div key={c.courier_id} className="flex items-center gap-3 p-3 rounded-xl bg-surface-2">
                  <div className="h-10 w-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">
                    {c.full_name[0] || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{c.full_name}</div>
                    <div className="text-xs text-text-soft flex items-center gap-2 flex-wrap">
                      <span className="flex items-center gap-1"><Star className="h-3 w-3 text-amber-500" /> {fixed(c.rating, 1)}</span>
                      <span>· {formatKm(c.distance_km)}</span>
                      {c.vehicle_plate && <span>· {c.vehicle_plate}</span>}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    loading={busyCourier === c.courier_id}
                    disabled={!!order.courier_id}
                    onClick={() => assign(c.courier_id)}
                  >
                    Biriktirish
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-3">Tarix</h3>
        <div className="space-y-2">
          {[...order.events].reverse().map((e) => (
            <div key={e.id} className="text-sm flex gap-3">
              <div className="text-text-mute shrink-0 w-32">{formatDateTime(e.created_at)}</div>
              <div className="font-medium">{e.message || e.type}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Row({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
      <div className="flex-1 min-w-0">
        <div className="text-xs text-text-mute">{label}</div>
        <div className="font-medium text-sm">{value}</div>
      </div>
    </div>
  );
}
