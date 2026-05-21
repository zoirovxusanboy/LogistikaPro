"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/Toast";
import { auth } from "@/lib/services";
import { ApiError } from "@/lib/api";

function ResetForm() {
  const router = useRouter();
  const search = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = useState(search.get("email") || "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await auth.resetPassword(email, code, password);
      toast({ variant: "success", title: "Parol o'zgartirildi", body: r.message });
      router.replace(`/login?email=${encodeURIComponent(email)}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Tiklab bo'lmadi", body: msg });
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!email) {
      toast({ variant: "error", title: "Email kerak" });
      return;
    }
    setResending(true);
    try {
      const r = await auth.forgotPassword(email);
      toast({ variant: "success", title: "Yangi kod yuborildi", body: r.message });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yuborib bo'lmadi", body: msg });
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        id="email"
        type="email"
        label="Email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="siz@mail.uz"
      />
      <Input
        id="code"
        label="Tiklash kodi"
        required
        maxLength={8}
        inputMode="numeric"
        autoFocus
        className="tracking-[0.4em] text-center text-xl"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
      />
      <PasswordInput
        id="new_password"
        label="Yangi parol"
        hint="Kamida 6 belgi"
        required
        minLength={6}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button type="submit" loading={loading} block size="lg">
        Parolni tiklash
      </Button>
      <button
        type="button"
        onClick={resend}
        disabled={resending}
        className="block w-full text-sm text-text-soft hover:text-text"
      >
        {resending ? "Yuborilmoqda…" : "Yangi kod yuborish"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Parolni tiklash"
      subtitle="Emailga yuborilgan kodni va yangi parolni kiriting."
      footer={
        <>
          <Link href="/login" className="link">Kirish sahifasi</Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <ResetForm />
      </Suspense>
    </AuthLayout>
  );
}
