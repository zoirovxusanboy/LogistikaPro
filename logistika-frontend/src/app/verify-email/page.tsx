"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { auth } from "@/lib/services";
import { ApiError } from "@/lib/api";

function VerifyForm() {
  const router = useRouter();
  const search = useSearchParams();
  const { toast } = useToast();
  const email = search.get("email") || "";
  const isCourier = search.get("courier") === "1";
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await auth.verifyEmail(email, code);
      toast({ variant: "success", title: "Tasdiqlandi", body: r.message });
      router.replace(isCourier ? "/login?email=" + encodeURIComponent(email) : "/login?email=" + encodeURIComponent(email));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Tasdiqlanmadi", body: msg });
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setResending(true);
    try {
      await auth.resendCode(email);
      toast({ variant: "success", title: "Yangi kod yuborildi" });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yuborib bo'lmadi", body: msg });
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title="Emailni tasdiqlang"
      subtitle={`${email} manziliga 6 xonali kod yubordik. Iltimos kodni kiriting.`}
      footer={
        <>
          <Link href="/login" className="link">Kirish sahifasi</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          id="code"
          label="Tasdiqlash kodi"
          required
          maxLength={8}
          inputMode="numeric"
          autoFocus
          className="tracking-[0.4em] text-center text-xl"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
        <Button type="submit" loading={loading} block size="lg">Tasdiqlash</Button>
        <button
          type="button"
          onClick={resend}
          disabled={resending}
          className="block w-full text-sm text-text-soft hover:text-text"
        >
          {resending ? "Yuborilmoqda…" : "Yangi kod yuborish"}
        </button>
        {isCourier && (
          <div className="text-sm text-text-soft bg-surface-2 p-3 rounded-xl">
            Kuryer arizasi: emailingiz tasdiqlangach, dispetcher tez orada siz bilan bog'lanadi va profilingizni faollashtiradi.
          </div>
        )}
      </form>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyForm />
    </Suspense>
  );
}
