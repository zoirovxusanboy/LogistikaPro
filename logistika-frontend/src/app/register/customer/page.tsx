"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/Toast";
import { auth } from "@/lib/services";
import { ApiError } from "@/lib/api";

export default function RegisterCustomerPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    phone_number: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  function setField<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await auth.registerCustomer({
        ...form,
        last_name: form.last_name || undefined,
        phone_number: form.phone_number || undefined,
      });
      toast({ variant: "success", title: "Tasdiqlash kodi yuborildi", body: "Email pochtangizni tekshiring" });
      router.push(`/verify-email?email=${encodeURIComponent(form.email)}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Ro'yxatdan o'tib bo'lmadi", body: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Mijoz sifatida ro'yxatdan o'tish"
      subtitle="Bir necha qadamda buyurtma berishni boshlang"
      footer={
        <>
          Hisobingiz bormi?{" "}
          <Link href="/login" className="link">Kirish</Link>
          {" · "}
          <Link href="/register/courier" className="link">Kuryer ro'yxati</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input id="first_name" label="Ism" required value={form.first_name} onChange={(e) => setField("first_name", e.target.value)} />
          <Input id="last_name" label="Familiya" value={form.last_name} onChange={(e) => setField("last_name", e.target.value)} />
        </div>
        <Input id="email" type="email" label="Email" required value={form.email} onChange={(e) => setField("email", e.target.value)} />
        <PhoneInput id="phone" label="Telefon (ixtiyoriy)" value={form.phone_number} onChange={(v) => setField("phone_number", v)} />
        <PasswordInput id="password" label="Parol" hint="Kamida 6 belgi" required minLength={6} value={form.password} onChange={(e) => setField("password", e.target.value)} />
        <Button type="submit" loading={loading} block size="lg">Davom etish</Button>
      </form>
    </AuthLayout>
  );
}
