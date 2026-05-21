"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, User, Truck } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { FilePicker } from "@/components/ui/FilePicker";
import { useToast } from "@/components/ui/Toast";
import { auth } from "@/lib/services";
import { ApiError } from "@/lib/api";

type Step = 1 | 2;

export default function RegisterCourierPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    phone_number: "",
    password: "",
    licence_number: "",
    licence_photo_url: "",
    vehicle_type: "Mashina",
    vehicle_plate: "",
    vehicle_capacity_kg: "",
  });
  const [loading, setLoading] = useState(false);

  function setField(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function nextStep(e: React.FormEvent) {
    e.preventDefault();
    if (!form.first_name || !form.email || !form.phone_number || form.password.length < 6) {
      toast({ variant: "error", title: "Maydonlarni to'ldiring", body: "Parol kamida 6 belgi" });
      return;
    }
    setStep(2);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.licence_photo_url) {
      toast({ variant: "error", title: "Guvohnoma rasmi yuklang" });
      return;
    }
    setLoading(true);
    try {
      await auth.registerCourier({
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name || undefined,
        phone_number: form.phone_number,
        password: form.password,
        licence_number: form.licence_number,
        licence_photo_url: form.licence_photo_url,
        vehicle_type: form.vehicle_type,
        vehicle_plate: form.vehicle_plate,
        vehicle_capacity_kg: form.vehicle_capacity_kg ? parseFloat(form.vehicle_capacity_kg) : undefined,
      });
      toast({ variant: "success", title: "So'rov yuborildi", body: "Avval emailni tasdiqlang" });
      router.push(`/verify-email?email=${encodeURIComponent(form.email)}&courier=1`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yuborib bo'lmadi", body: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Kuryer sifatida ariza"
      subtitle={step === 1 ? "1-qadam: shaxsiy ma'lumot" : "2-qadam: transport va hujjat"}
      footer={
        <>
          Hisobingiz bormi? <Link href="/login" className="link">Kirish</Link>
        </>
      }
    >
      <Stepper step={step} />

      {step === 1 ? (
        <form onSubmit={nextStep} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input id="first_name" label="Ism" required value={form.first_name} onChange={(e) => setField("first_name", e.target.value)} />
            <Input id="last_name" label="Familiya" value={form.last_name} onChange={(e) => setField("last_name", e.target.value)} />
          </div>
          <Input id="email" type="email" label="Email" required value={form.email} onChange={(e) => setField("email", e.target.value)} />
          <PhoneInput id="phone" label="Telefon" required value={form.phone_number} onChange={(v) => setField("phone_number", v)} />
          <PasswordInput id="password" label="Parol" hint="Kamida 6 belgi" required minLength={6} value={form.password} onChange={(e) => setField("password", e.target.value)} />
          <Button type="submit" block size="lg">
            Davom etish <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <Input id="licence" label="Guvohnoma raqami" required value={form.licence_number} onChange={(e) => setField("licence_number", e.target.value)} />
          <FilePicker
            label="Guvohnoma rasmi"
            required
            value={form.licence_photo_url}
            onChange={(path) => setField("licence_photo_url", path)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input id="vehicle_type" label="Transport turi" required value={form.vehicle_type} onChange={(e) => setField("vehicle_type", e.target.value)} />
            <Input id="vehicle_plate" label="Davlat raqami" required value={form.vehicle_plate} onChange={(e) => setField("vehicle_plate", e.target.value)} />
          </div>
          <Input id="capacity" type="number" label="Maks. yuk (kg, ixtiyoriy)" min="1" value={form.vehicle_capacity_kg} onChange={(e) => setField("vehicle_capacity_kg", e.target.value)} />
          <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
            <Button type="button" variant="secondary" size="lg" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4" /> Orqaga
            </Button>
            <Button type="submit" loading={loading} block size="lg">Yuborish</Button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}

function Stepper({ step }: { step: Step }) {
  const items = [
    { num: 1, label: "Hisob", icon: <User className="h-4 w-4" /> },
    { num: 2, label: "Transport", icon: <Truck className="h-4 w-4" /> },
  ];
  return (
    <div className="flex items-center gap-2 mb-5">
      {items.map((it, i) => {
        const active = step >= it.num;
        const current = step === it.num;
        return (
          <div key={it.num} className="flex items-center gap-2 flex-1">
            <div
              className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                active ? "bg-brand-600 text-white" : "bg-surface-2 text-text-mute"
              } ${current ? "ring-4 ring-brand-100" : ""}`}
            >
              {it.icon}
            </div>
            <div className={`text-sm font-medium ${active ? "text-text" : "text-text-mute"}`}>{it.label}</div>
            {i < items.length - 1 && (
              <div className={`flex-1 h-0.5 ${step > it.num ? "bg-brand-600" : "bg-border"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
