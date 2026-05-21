"use client";

import { useState } from "react";
import {
  Mail,
  User as UserIcon,
  Lock,
  Shield,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/store/auth";
import { auth as authApi } from "@/lib/services";
import { ApiError, staticUrl } from "@/lib/api";

const ROLE_LABEL: Record<string, string> = {
  admin: "Administrator",
  dispatcher: "Dispetcher",
  courier: "Kuryer",
  customer: "Mijoz",
};

export function ProfileForm() {
  const { user, refreshMe } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    phone_number: user?.phone_number || "",
    avatar_url: user?.avatar_url || "",
  });
  const [saving, setSaving] = useState(false);

  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [pwdSaving, setPwdSaving] = useState(false);

  if (!user) return null;

  function setField<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateMe({
        first_name: form.first_name,
        last_name: form.last_name || null,
        phone_number: form.phone_number || null,
        avatar_url: form.avatar_url || null,
      });
      await refreshMe();
      toast({ variant: "success", title: "Saqlandi", body: "Profil ma'lumotlari yangilandi" });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Saqlab bo'lmadi", body: msg });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pwd.next !== pwd.confirm) {
      toast({ variant: "error", title: "Parollar mos emas" });
      return;
    }
    if (pwd.next.length < 6) {
      toast({ variant: "error", title: "Yangi parol juda qisqa", body: "Kamida 6 belgi" });
      return;
    }
    setPwdSaving(true);
    try {
      await authApi.changePassword(pwd.current, pwd.next);
      setPwd({ current: "", next: "", confirm: "" });
      toast({ variant: "success", title: "Parol yangilandi" });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "O'zgartirib bo'lmadi", body: msg });
    } finally {
      setPwdSaving(false);
    }
  }

  const initials =
    (user.first_name?.[0] || "") + (user.last_name?.[0] || "");
  const roleLabel = ROLE_LABEL[user.role] || user.role;
  const created = user.created_at
    ? new Date(user.created_at).toLocaleDateString("uz-UZ", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <div className="space-y-6">
      {/* Hero card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-accent-600 to-brand-500 text-white p-6 sm:p-8 shadow-elevated">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-black/10 blur-2xl" />
        <div className="relative flex items-center gap-5">
          <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-2xl ring-4 ring-white/30 bg-white/15 backdrop-blur flex items-center justify-center text-3xl font-bold overflow-hidden shrink-0">
            {form.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={staticUrl(form.avatar_url)} alt="" className="h-full w-full object-cover" />
            ) : (
              <span>{initials.toUpperCase() || "?"}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs uppercase tracking-wider opacity-80">{roleLabel}</div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight truncate">
              {user.first_name} {user.last_name || ""}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-2 text-sm">
              <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur rounded-lg px-2.5 py-1">
                <Mail className="h-3.5 w-3.5" /> {user.email}
              </span>
              {user.is_email_verified && (
                <span className="inline-flex items-center gap-1.5 bg-emerald-400/30 rounded-lg px-2.5 py-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Tasdiqlangan
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Meta strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card className="!p-4">
          <div className="text-xs text-text-mute flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" /> Rol
          </div>
          <div className="mt-1 font-semibold capitalize">{roleLabel}</div>
        </Card>
        <Card className="!p-4">
          <div className="text-xs text-text-mute flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" /> Holat
          </div>
          <div className="mt-1">
            <Badge variant={user.is_active ? "success" : "warning"}>
              {user.is_active ? "Faol" : "Faol emas"}
            </Badge>
          </div>
        </Card>
        <Card className="!p-4 col-span-2 sm:col-span-1">
          <div className="text-xs text-text-mute flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Ro'yxatdan o'tgan
          </div>
          <div className="mt-1 font-semibold">{created}</div>
        </Card>
      </div>

      {/* Profile form */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white flex items-center justify-center">
            <UserIcon className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight">Shaxsiy ma'lumotlar</h2>
            <p className="text-xs text-text-mute">Ism, familiya, telefon va avatarni tahrirlang</p>
          </div>
        </div>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id="first_name"
              label="Ism"
              required
              value={form.first_name}
              onChange={(e) => setField("first_name", e.target.value)}
            />
            <Input
              id="last_name"
              label="Familiya"
              value={form.last_name}
              onChange={(e) => setField("last_name", e.target.value)}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id="email"
              label="Email"
              type="email"
              value={user.email}
              readOnly
              hint="Email manzilini o'zgartirib bo'lmaydi"
              className="bg-surface-2 cursor-not-allowed"
            />
            <PhoneInput
              id="phone"
              label="Telefon raqam"
              value={form.phone_number}
              onChange={(v) => setField("phone_number", v)}
            />
          </div>
          <Input
            id="avatar_url"
            label="Avatar URL"
            placeholder="https://..."
            value={form.avatar_url}
            onChange={(e) => setField("avatar_url", e.target.value)}
            hint="Profil rasmingiz URL manzilini kiriting (ixtiyoriy)"
          />
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="submit" loading={saving}>
              <UserIcon className="h-4 w-4" /> Saqlash
            </Button>
          </div>
        </form>
      </Card>

      {/* Password change */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center">
            <Lock className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight">Parolni o'zgartirish</h2>
            <p className="text-xs text-text-mute">Joriy parolni va yangi parolni kiriting</p>
          </div>
        </div>
        <form onSubmit={changePassword} className="space-y-4 max-w-lg">
          <PasswordInput
            id="current_password"
            label="Joriy parol"
            required
            value={pwd.current}
            onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <PasswordInput
              id="new_password"
              label="Yangi parol"
              hint="Kamida 6 belgi"
              required
              minLength={6}
              value={pwd.next}
              onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))}
            />
            <PasswordInput
              id="confirm_password"
              label="Yangi parolni takrorlang"
              required
              minLength={6}
              value={pwd.confirm}
              onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
            />
          </div>
          <div className="flex items-center justify-end pt-2">
            <Button type="submit" variant="danger" loading={pwdSaving}>
              <Lock className="h-4 w-4" /> Parolni o'zgartirish
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
