"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft, Phone, MapPin, Package,
  CheckCircle2, Truck, Navigation, AlertTriangle, Send,
} from "lucide-react";
import { courier } from "@/lib/services";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { formatKm, formatMin, formatUZS } from "@/lib/utils";
import { useCourierGps } from "@/hooks/useCourierGps";
import type { OrderDetail } from "@/types/api";
import DynamicMap from "@/components/maps/DynamicMap";

export default function CourierOrderDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderId = parseInt(params.id, 10);
  const { toast } = useToast();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [showEsc, setShowEsc] = useState(false);
  const [esc, setEsc] = useState({ note: "", suggested_address: "", suggested_receiver_name: "", suggested_receiver_phone: "" });

  useCourierGps(true, orderId);

  const reload = useCallback(() => {
    courier.getOrder(orderId).then(setOrder).catch(() => {});
  }, [orderId]);

  useEffect(() => {
    reload();
    const id = setInterval(reload, 15000);
    return () => clearInterval(id);
  }, [reload]);

  if (!order) return <div className="card p-8 text-center text-text-soft">Yuklanmoqda…</div>;

  const target =
    order.status === "assigned" ? { lat: Number(order.pickup_lat), lng: Number(order.pickup_lng), label: "olib ketish" } :
    order.status === "picked_up" || order.status === "in_progress" ? { lat: Number(order.dropoff_lat), lng: Number(order.dropoff_lng), label: "yetkazish" } :
    null;

  const markers: { position: [number, number]; label?: string; color?: string }[] = [
    { position: [Number(order.pickup_lat), Number(order.pickup_lng)], label: "Olib ketish", color: "#16a34a" },
    { position: [Number(order.dropoff_lat), Number(order.dropoff_lng)], label: "Yetkazish", color: "#dc2626" },
  ];

  async function action(name: string, fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      toast({ variant: "success", title: name });
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: name + " bajarilmadi", body: msg });
    } finally {
      setBusy(false);
    }
  }

  async function submitEsc(e: React.FormEvent) {
    e.preventDefault();
    if (!esc.note) {
      toast({ variant: "error", title: "Sababini yozing" });
      return;
    }
    setBusy(true);
    try {
      await courier.escalate(order!.id, {
        note: esc.note,
        suggested_address: esc.suggested_address || undefined,
        suggested_receiver_name: esc.suggested_receiver_name || undefined,
        suggested_receiver_phone: esc.suggested_receiver_phone || undefined,
      });
      toast({ variant: "success", title: "Eskalatsiya yuborildi" });
      setShowEsc(false);
      setEsc({ note: "", suggested_address: "", suggested_receiver_name: "", suggested_receiver_phone: "" });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yuborilmadi", body: msg });
    } finally {
      setBusy(false);
    }
  }

  function openExternalRoute() {
    if (!target) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}&travelmode=driving`;
    window.open(url, "_blank");
  }

  return (
    <div className="space-y-4 animate-fadeIn pb-32">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 rounded-lg hover:bg-surface-2"><ArrowLeft className="h-5 w-5" /></button>
        <div className="flex-1">
          <div className="text-sm text-text-mute">#{order.code}</div>
          <h1 className="text-xl font-bold">{order.title}</h1>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <DynamicMap
        center={[Number(order.pickup_lat), Number(order.pickup_lng)]}
        markers={markers}
        routeGeometry={order.route_geometry}
        height={300}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4 text-center">
          <div className="text-xs text-text-mute">Masofa</div>
          <div className="text-xl font-bold">{formatKm(order.distance_km)}</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-xs text-text-mute">Daromad</div>
          <div className="text-xl font-bold text-brand-700">{formatUZS(order.total_price)}</div>
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <Row icon={<MapPin className="h-5 w-5 text-success-500" />} label="Olib ketish" value={order.pickup_address} />
        <Row icon={<MapPin className="h-5 w-5 text-danger-500" />} label="Yetkazish" value={order.dropoff_address} />
        {order.receiver_name && <Row icon={<Package className="h-5 w-5" />} label="Qabul qiluvchi" value={order.receiver_name} />}
        {order.receiver_phone && (
          <a href={`tel:${order.receiver_phone}`} className="flex items-center gap-3 -mx-4 px-4 py-2 hover:bg-surface-2">
            <Phone className="h-5 w-5 text-brand-600" />
            <div>
              <div className="text-xs text-text-mute">Tel</div>
              <div className="font-medium text-brand-700">{order.receiver_phone}</div>
            </div>
          </a>
        )}
        {order.description && <Row icon={<Package className="h-5 w-5" />} label="Izoh" value={order.description} />}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {target && (
          <Button size="lg" variant="secondary" onClick={openExternalRoute}>
            <Navigation className="h-5 w-5" /> Yo'l ko'rsatish
          </Button>
        )}
        <Button size="lg" variant="secondary" onClick={() => setShowEsc((v) => !v)}>
          <AlertTriangle className="h-5 w-5" /> Ma'lumot xato
        </Button>
      </div>

      {showEsc && (
        <form onSubmit={submitEsc} className="card p-5 space-y-3 border-warning-500 bg-amber-50 border-2">
          <div className="font-semibold text-warning-600">Dispetcherga xabar</div>
          <Textarea label="Sababi" required value={esc.note} onChange={(e) => setEsc({ ...esc, note: e.target.value })} />
          <Input label="Taklif: yangi manzil" value={esc.suggested_address} onChange={(e) => setEsc({ ...esc, suggested_address: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Input label="Yangi qabul qiluvchi" value={esc.suggested_receiver_name} onChange={(e) => setEsc({ ...esc, suggested_receiver_name: e.target.value })} />
            <Input label="Yangi telefon" value={esc.suggested_receiver_phone} onChange={(e) => setEsc({ ...esc, suggested_receiver_phone: e.target.value })} />
          </div>
          <Button type="submit" loading={busy}><Send className="h-4 w-4" /> Yuborish</Button>
        </form>
      )}

      <div className="fixed bottom-0 left-0 right-0 lg:left-72 bg-surface/95 backdrop-blur border-t border-border p-3 z-30">
        <div className="max-w-2xl mx-auto">
          {order.status === "assigned" && (
            <Button size="xl" block variant="success" loading={busy} onClick={() => action("Yuk olindi", () => courier.pickup(order.id))}>
              <Package className="h-6 w-6" /> Yuk olindi
            </Button>
          )}
          {order.status === "picked_up" && (
            <Button size="xl" block loading={busy} onClick={() => action("Yo'lga chiqildi", () => courier.start(order.id))}>
              <Truck className="h-6 w-6" /> Yo'lga chiqdim
            </Button>
          )}
          {order.status === "in_progress" && (
            <Button size="xl" block variant="success" loading={busy} onClick={() => action("Yetkazildi", () => courier.deliver(order.id))}>
              <CheckCircle2 className="h-6 w-6" /> Yetkazdim
            </Button>
          )}
          {order.status === "delivered" && (
            <Button size="xl" block variant="success" loading={busy} onClick={() => action("Yakunlandi", () => courier.complete(order.id))}>
              <CheckCircle2 className="h-6 w-6" /> Yakunlash
            </Button>
          )}
          {(order.status === "completed" || order.status === "cancelled") && (
            <div className="text-center text-text-soft text-sm">Buyurtma yopildi</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="shrink-0 mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-text-mute">{label}</div>
        <div className="font-medium">{value}</div>
      </div>
    </div>
  );
}
