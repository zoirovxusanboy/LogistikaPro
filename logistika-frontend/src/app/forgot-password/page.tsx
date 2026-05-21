"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { auth } from "@/lib/services";
import { ApiError } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await auth.forgotPassword(email);
      toast({ variant: "success", title: "Tekshiring", body: r.message });
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: "Yuborib bo'lmadi", body: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Parolni unutdingizmi?"
      subtitle="Email manzilingizni kiriting — tiklash kodini yuboramiz."
      footer={
        <>
          <Link href="/login" className="link">Kirish sahifasi</Link>
          {" · "}
          <Link href="/register/customer" className="link">Ro'yxatdan o'tish</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          id="email"
          type="email"
          label="Email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="siz@mail.uz"
        />
        <Button type="submit" loading={loading} block size="lg">
          Tiklash kodini yuborish
        </Button>
      </form>
    </AuthLayout>
  );
}
