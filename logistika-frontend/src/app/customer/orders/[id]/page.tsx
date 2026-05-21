"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, X, Phone, Truck, MessageCircle, MapPin } from "lucide-react";
import { customer } from "@/lib/services";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { ApiError, WS_URL } from "@/lib/api";
import { formatDateTime, formatKm, formatMin, formatUZS, formatRelative } from "@/lib/utils";
import type { OrderDetail } from "@/types/api";
import DynamicMap from "@/components/maps/DynamicMap";

export default function CustomerOrderDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderId = parseInt(params.id, 10);
  const { toast } = useToast();
  const confirm = useConfirm();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [courierLoc, setCourierLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [showFix, setShowFix] = useState(false);
  const [fix, setFix] = useState({ code: "", receiver_name: "", receiver_phone: "", dropoff_address: "" });
  const [fixing, setFixing] = useState(false);

  const reload = useCallback(() => {
    customer.getOrder(orderId).then(setOrder).catch(() => {});
  }, [orderId]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const token = localStorage.getItem("logistika.token");
    if (!token) return;
    const ws = new WebSocket(`${WS_URL}?token=${token}`);
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "courier.location" && msg.order_id === orderId) {
          setCourierLoc({ lat: msg.lat, lng: msg.lng });
        }
        if ((msg.type === "order.status" || msg.type === "order.updated") && msg.order_id === orderId) {
          reload();
        }
      } catch {}
    };
    ws.onerror = () => {};
    return () => ws.close();
  }, [orderId, reload]);

  if (!order) return <div className="card p-10 text-center text-text-soft">Yuklanmoqda…</div>;

  const markers: { position: [number, number]; label?: string; color?: string }[] = [
    { position: [Number(order.pickup_lat), Number(order.pickup_lng)], label: "Olib ketish", color: "#16a34a" },
    { position: [Number(order.dropoff_lat), Number(order.dropoff_lng)], label: "Yetkazish", color: "#dc2626" },
  ];
  if (courierLoc) markers.push({ position: [courierLoc.lat, courierLoc.lng], label: "Kuryer", color: "#4f46e5" });

  const fixRequested = order.events.find((e) => e.type === "customer_data_fix_requested");

  async function cancel() {
    const ok = await confirm({
      title: "Buyurtmani bekor qilish?",
      body: `#${order!.code} buyurtma bekor qilinadi. Bu amalni qaytarib bo'lmaydi.`,
      confirmText: "Ha, bekor qilish",
      cancelText: "Yo'q",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await customer.cancelOrder(order!.id);
      toast({ variant: "success", title: "Bekor qilindi" });
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Bekor qilib bo'lmadi", body: msg });
    }
  }

  async function submitFix(e: React.FormEvent) {
    e.preventDefault();
    setFixing(true);
    try {
      await customer.confirmUpdate(order!.id, {
        code: fix.code,
        receiver_name: fix.receiver_name || undefined,
        receiver_phone: fix.receiver_phone || undefined,
        dropoff_address: fix.dropoff_address || undefined,
      });
      toast({ variant: "success", title: "Ma'lumot yangilandi" });
      setShowFix(false);
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yangilanmadi", body: msg });
    } finally {
      setFixing(false);
    }
  }

  const cancellable = order.status === "pending" || order.status === "assigned";

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 rounded-lg hover:bg-surface-2"><ArrowLeft className="h-5 w-5" /></button>
        <div className="flex-1">
          <div className="text-sm text-text-mute">Buyurtma</div>
          <h1 className="text-2xl font-bold">#{order.code}</h1>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <DynamicMap
        center={[Number(order.pickup_lat), Number(order.pickup_lng)]}
        markers={markers}
        routeGeometry={order.route_geometry}
        height={360}
      />

      {fixRequested && !order.events.find((e) => e.type === "customer_data_fixed" && e.created_at > fixRequested.created_at) && (
        <div className="card p-4 border-warning-500 bg-amber-50 border-2 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-warning-600">
            <MessageCircle className="h-5 w-5" /> Kuryerdan so'rov
          </div>
          <p className="text-sm text-text-soft">
            Kuryer ma'lumotlarda nomuvofiqlik aniqladi: <strong>{fixRequested.message}</strong>
          </p>
          <p className="text-sm text-text-soft">
            Tasdiqlash kodi emailingizga yuborildi. Yangi ma'lumotni kiritib, kodni kiriting.
          </p>
          <Button onClick={() => setShowFix((v) => !v)}>{showFix ? "Yopish" : "Yangilash"}</Button>
          {showFix && (
            <form onSubmit={submitFix} className="space-y-3">
              <Input label="Tasdiqlash kodi" required maxLength={8} value={fix.code} onChange={(e) => setFix({ ...fix, code: e.target.value })} />
              <Input label="Yangi qabul qiluvchi ismi" value={fix.receiver_name} onChange={(e) => setFix({ ...fix, receiver_name: e.target.value })} />
              <Input label="Yangi qabul qiluvchi tel" value={fix.receiver_phone} onChange={(e) => setFix({ ...fix, receiver_phone: e.target.value })} />
              <Input label="Yangi yetkazish manzili" value={fix.dropoff_address} onChange={(e) => setFix({ ...fix, dropoff_address: e.target.value })} />
              <Button type="submit" loading={fixing}>Tasdiqlash</Button>
            </form>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5 space-y-3">
          <h3 className="font-semibold mb-1">Tafsilot</h3>
          <Detail icon={<MapPin className="h-4 w-4 text-success-500" />} label="Olib ketish" value={order.pickup_address} />
          <Detail icon={<MapPin className="h-4 w-4 text-danger-500" />} label="Yetkazish" value={order.dropoff_address} />
          <Detail label="Yuk" value={`${order.weight_kg} kg`} />
          {order.receiver_name && <Detail label="Qabul qiluvchi" value={order.receiver_name} />}
          {order.receiver_phone && <Detail icon={<Phone className="h-4 w-4" />} label="Tel" value={order.receiver_phone} />}
        </div>
        <div className="card p-5 space-y-3">
          <h3 className="font-semibold">Hisob</h3>
          <Row label="Masofa" value={formatKm(order.distance_km)} />
          <Row label="Vaqt" value={formatMin(order.duration_min)} />
          <Row label="Jami narx" value={formatUZS(order.total_price)} bold />
        </div>
      </div>

      {cancellable && (
        <Button variant="danger" onClick={cancel}><X className="h-4 w-4" /> Bekor qilish</Button>
      )}

      <div className="card p-5">
        <h3 className="font-semibold mb-3 flex items-center gap-2"><Truck className="h-4 w-4" /> Tarix</h3>
        <div className="space-y-3">
          {order.events.length === 0 && <div className="text-sm text-text-mute">Hodisa yo'q</div>}
          {[...order.events].reverse().map((e) => (
            <div key={e.id} className="flex gap-3">
              <div className="h-2 w-2 mt-2 rounded-full bg-brand-500 shrink-0" />
              <div className="flex-1">
                <div className="text-sm font-medium">{e.message || e.type}</div>
                <div className="text-xs text-text-mute">{formatDateTime(e.created_at)} · {formatRelative(e.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Detail({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-text-mute flex items-center gap-1.5">{icon}{label}</div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-text-soft">{label}</span>
      <span className={bold ? "font-bold text-lg" : "font-medium"}>{value}</span>
    </div>
  );
}
