"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useAuth, rolePath } from "@/store/auth";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { auth as authApi } from "@/lib/services";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const { login } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState(search.get("email") || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const tok = await login(email, password);
      toast({ variant: "success", title: "Xush kelibsiz!" });
      router.replace(rolePath(tok.role));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && /tasdiqlanmagan/i.test(err.message)) {
        try {
          await authApi.resendCode(email);
        } catch {
          // jim — keyingi qadam emailda kod allaqachon bor bo'lsa ham ishlatadi
        }
        toast({
          variant: "info",
          title: "Email tasdiqlanmagan",
          body: "Tasdiqlash kodini emailga qayta yubordik.",
        });
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
        return;
      }
      const msg = err instanceof ApiError ? err.message : "Xatolik yuz berdi";
      toast({ variant: "error", title: "Kira olmadik", body: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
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
      <PasswordInput
        id="password"
        label="Parol"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm link">
          Parolni unutdingizmi?
        </Link>
      </div>
      <Button type="submit" loading={loading} block size="lg">Kirish</Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout
      title="Tizimga kirish"
      subtitle="Email va parolingizni kiriting"
      footer={
        <>
          Hisobingiz yo'qmi?{" "}
          <Link href="/register/customer" className="link">Mijoz</Link>
          {" yoki "}
          <Link href="/register/courier" className="link">Kuryer</Link>{" "}sifatida ro'yxatdan o'ting
        </>
      }
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
