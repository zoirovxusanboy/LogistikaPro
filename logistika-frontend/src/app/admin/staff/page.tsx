"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { admin } from "@/lib/services";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import type { UserRole } from "@/types/api";

const ROLES: { value: UserRole; label: string; desc: string }[] = [
  { value: "admin", label: "Admin", desc: "Statistika, foydalanuvchilar, xodim yaratish" },
  { value: "dispatcher", label: "Dispetcher", desc: "Buyurtma biriktirish, kuryer aktivatsiyasi" },
];

export default function CreateStaffPage() {
  const { toast } = useToast();
  const [form, setForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    phone_number: "",
    password: "",
    role: "dispatcher" as UserRole,
  });
  const [busy, setBusy] = useState(false);

  function setField<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await admin.createStaff({
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name || undefined,
        phone_number: form.phone_number || undefined,
        password: form.password,
        role: form.role,
      });
      toast({ variant: "success", title: "Xodim yaratildi" });
      setForm({ email: "", first_name: "", last_name: "", phone_number: "", password: "", role: form.role });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yaratib bo'lmadi", body: msg });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-5 animate-fadeIn">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center">
          <UserPlus className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Yangi xodim yaratish</h1>
          <p className="text-text-soft">Admin yoki dispetcher hisobini darhol yarating.</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {ROLES.map((r) => (
          <button
            key={r.value}
            onClick={() => setField("role", r.value)}
            className={`card p-5 text-left transition-all ${
              form.role === r.value ? "ring-2 ring-brand-500" : ""
            }`}
          >
            <div className="font-semibold">{r.label}</div>
            <div className="text-sm text-text-soft mt-1">{r.desc}</div>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="card p-5 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Ism" required value={form.first_name} onChange={(e) => setField("first_name", e.target.value)} />
          <Input label="Familiya" value={form.last_name} onChange={(e) => setField("last_name", e.target.value)} />
        </div>
        <Input type="email" label="Email" required value={form.email} onChange={(e) => setField("email", e.target.value)} />
        <PhoneInput label="Telefon (ixtiyoriy)" value={form.phone_number} onChange={(v) => setField("phone_number", v)} />
        <PasswordInput label="Parol" required minLength={6} value={form.password} onChange={(e) => setField("password", e.target.value)} />
        <Button type="submit" loading={busy} block size="lg"><UserPlus className="h-4 w-4" /> Yaratish</Button>
      </form>
    </div>
  );
}
