"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { MapPin, Crosshair } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { useToast } from "@/components/ui/Toast";
import { customer } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { formatKm, formatMin, formatUZS, reverseGeocode } from "@/lib/utils";
import type { GeoPoint, RouteEstimate } from "@/types/api";
import DynamicMap from "@/components/maps/DynamicMap";

const DEFAULT_CENTER: [number, number] = [41.3111, 69.2797]; // Tashkent

type Step = "pickup" | "dropoff";

export default function NewOrderPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("pickup");
  const [pickup, setPickup] = useState<GeoPoint | null>(null);
  const [dropoff, setDropoff] = useState<GeoPoint | null>(null);
  const [pickupAddr, setPickupAddr] = useState("");
  const [dropoffAddr, setDropoffAddr] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [weight, setWeight] = useState(1);
  const [receiver, setReceiver] = useState({ name: "", phone: "" });
  const [estimate, setEstimate] = useState<RouteEstimate | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resolvingPickup, setResolvingPickup] = useState(false);
  const [resolvingDropoff, setResolvingDropoff] = useState(false);
  const [initialCenter, setInitialCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [initialZoom, setInitialZoom] = useState<number>(12);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setInitialCenter([pos.coords.latitude, pos.coords.longitude]);
        setInitialZoom(15);
      },
      () => {},
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60_000 }
    );
  }, []);

  const center: [number, number] = useMemo(() => {
    if (pickup) return [pickup.latitude, pickup.longitude];
    return initialCenter;
  }, [pickup, initialCenter]);

  useEffect(() => {
    if (!pickup || !dropoff) {
      setEstimate(null);
      return;
    }
    setEstimating(true);
    customer
      .estimate(pickup, dropoff, weight)
      .then(setEstimate)
      .catch(() => setEstimate(null))
      .finally(() => setEstimating(false));
  }, [pickup, dropoff, weight]);

  const markers = useMemo(() => {
    const m: { position: [number, number]; label?: string; color?: string }[] = [];
    if (pickup) m.push({ position: [pickup.latitude, pickup.longitude], label: "Olib ketish", color: "#16a34a" });
    if (dropoff) m.push({ position: [dropoff.latitude, dropoff.longitude], label: "Yetkazish", color: "#dc2626" });
    return m;
  }, [pickup, dropoff]);

  async function fillAddressFor(target: Step, lat: number, lng: number) {
    const setResolving = target === "pickup" ? setResolvingPickup : setResolvingDropoff;
    const setAddr = target === "pickup" ? setPickupAddr : setDropoffAddr;
    setResolving(true);
    const name = await reverseGeocode(lat, lng);
    setResolving(false);
    if (name) setAddr(name);
  }

  function handleMapClick(lat: number, lng: number) {
    if (step === "pickup") {
      setPickup({ latitude: lat, longitude: lng });
      setStep("dropoff");
      void fillAddressFor("pickup", lat, lng);
    } else {
      setDropoff({ latitude: lat, longitude: lng });
      void fillAddressFor("dropoff", lat, lng);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      toast({ variant: "error", title: "Brauzeringiz GPS'ni qo'llab-quvvatlamaydi" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (step === "pickup") {
          setPickup({ latitude: lat, longitude: lng });
          setStep("dropoff");
          void fillAddressFor("pickup", lat, lng);
        } else {
          setDropoff({ latitude: lat, longitude: lng });
          void fillAddressFor("dropoff", lat, lng);
        }
      },
      () => toast({ variant: "error", title: "Joylashuv olinmadi" })
    );
  }

  async function submit() {
    if (!pickup || !dropoff || !pickupAddr || !dropoffAddr || !title) {
      toast({ variant: "error", title: "Barcha asosiy maydonlarni to'ldiring" });
      return;
    }
    setSubmitting(true);
    try {
      const order = await customer.createOrder({
        title,
        description: description || undefined,
        weight_kg: weight,
        pickup_address: pickupAddr,
        pickup,
        dropoff_address: dropoffAddr,
        dropoff,
        receiver_name: receiver.name || undefined,
        receiver_phone: receiver.phone || undefined,
      });
      toast({ variant: "success", title: "Buyurtma yaratildi", body: "#" + order.code });
      router.push(`/customer/orders/${order.id}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Saqlab bo'lmadi", body: msg });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold">Yangi buyurtma</h1>
        <p className="text-text-soft">Xaritadan ikki nuqtani tanlang yoki "Mening joylashuvim" tugmasidan foydalaning.</p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStep("pickup")}
              className={`flex-1 card p-3 text-left transition-all ${step === "pickup" ? "ring-2 ring-brand-500" : ""}`}
            >
              <div className="text-xs text-text-mute">1-qadam</div>
              <div className="font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-success-500" /> Olib ketish nuqtasi
              </div>
              <div className="text-xs text-text-soft mt-0.5 truncate">
                {resolvingPickup
                  ? "Manzil aniqlanmoqda…"
                  : pickupAddr
                  ? pickupAddr
                  : pickup
                  ? `${pickup.latitude.toFixed(5)}, ${pickup.longitude.toFixed(5)}`
                  : "Xaritadan tanlang"}
              </div>
            </button>
            <button
              onClick={() => setStep("dropoff")}
              className={`flex-1 card p-3 text-left transition-all ${step === "dropoff" ? "ring-2 ring-brand-500" : ""}`}
            >
              <div className="text-xs text-text-mute">2-qadam</div>
              <div className="font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-danger-500" /> Yetkazish nuqtasi
              </div>
              <div className="text-xs text-text-soft mt-0.5 truncate">
                {resolvingDropoff
                  ? "Manzil aniqlanmoqda…"
                  : dropoffAddr
                  ? dropoffAddr
                  : dropoff
                  ? `${dropoff.latitude.toFixed(5)}, ${dropoff.longitude.toFixed(5)}`
                  : "Xaritadan tanlang"}
              </div>
            </button>
          </div>

          <DynamicMap
            center={center}
            zoom={pickup ? 13 : initialZoom}
            markers={markers}
            routeGeometry={estimate?.geometry}
            onMapClick={handleMapClick}
            height={460}
          />

          <Button variant="secondary" onClick={useMyLocation}>
            <Crosshair className="h-4 w-4" /> Mening joylashuvim
          </Button>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <div className="card p-5 space-y-3">
            <Input label="Buyurtma nomi" placeholder="Hujjat / Posylka / ..." value={title} onChange={(e) => setTitle(e.target.value)} required />
            <Input
              label="Olib ketish manzili"
              placeholder={resolvingPickup ? "Manzil aniqlanmoqda…" : "Ko'cha, uy raqami"}
              hint={resolvingPickup ? "Manzil aniqlanmoqda…" : "Xaritadan tanlasangiz avtomatik to'ldiriladi"}
              value={pickupAddr}
              onChange={(e) => setPickupAddr(e.target.value)}
              required
            />
            <Input
              label="Yetkazish manzili"
              placeholder={resolvingDropoff ? "Manzil aniqlanmoqda…" : "Ko'cha, uy raqami"}
              hint={resolvingDropoff ? "Manzil aniqlanmoqda…" : "Xaritadan tanlasangiz avtomatik to'ldiriladi"}
              value={dropoffAddr}
              onChange={(e) => setDropoffAddr(e.target.value)}
              required
            />
            <Input
              type="number"
              label="Og'irlik (kg)"
              min={0.1}
              step={0.1}
              value={weight}
              onChange={(e) => setWeight(parseFloat(e.target.value || "1"))}
            />
            <Textarea label="Izoh (ixtiyoriy)" value={description} onChange={(e) => setDescription(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Qabul qiluvchi ismi" value={receiver.name} onChange={(e) => setReceiver((r) => ({ ...r, name: e.target.value }))} />
              <PhoneInput label="Tel raqami" value={receiver.phone} onChange={(v) => setReceiver((r) => ({ ...r, phone: v }))} />
            </div>
          </div>

          <div className="card p-5 bg-gradient-to-br from-brand-50 to-accent-50 border-brand-200">
            <div className="text-sm font-semibold text-brand-700 mb-3">Hisob-kitob</div>
            {!pickup || !dropoff ? (
              <div className="text-sm text-text-soft">Ikkala nuqtani tanlaganingizdan keyin chiqadi.</div>
            ) : estimating ? (
              <div className="text-sm text-text-soft animate-pulseSoft">Hisoblanmoqda…</div>
            ) : estimate ? (
              <div className="space-y-2 text-sm">
                <Row label="Masofa" value={formatKm(estimate.distance_km)} />
                <Row label="Taxminiy vaqt" value={formatMin(estimate.duration_min)} />
                <div className="border-t border-brand-200 my-2" />
                <Row label="Jami narx" value={formatUZS(estimate.total_price)} bold />
              </div>
            ) : (
              <div className="text-sm text-danger-600">Hisoblab bo'lmadi</div>
            )}
          </div>

          <Button block size="lg" onClick={submit} loading={submitting} disabled={!estimate}>
            Buyurtma berish
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-text-soft">{label}</span>
      <span className={bold ? "font-bold text-lg text-brand-700" : "font-medium"}>{value}</span>
    </div>
  );
}
