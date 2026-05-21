import Link from "next/link";
import { ReactNode } from "react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-bg relative">
      <ThemeToggle className="fixed top-4 right-4 z-50" />
      <div className="hidden lg:flex relative bg-gradient-to-br from-brand-600 via-brand-700 to-accent-600 text-white p-12">
        <div className="relative z-10 self-end max-w-lg">
          <Link href="/" className="inline-flex items-center gap-2 mb-12">
            <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center font-bold">L</div>
            <span className="font-bold text-xl">Logistika</span>
          </Link>
          <h2 className="text-4xl font-bold leading-tight mb-4">
            Yetkazib berish endi soddaroq.
          </h2>
          <p className="text-white/80">
            Eng yaqin kuryer, eng qisqa yo'l, real-time kuzatuv. Barchasi bir tizimda.
          </p>
        </div>
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }} />
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2 mb-8">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white font-bold">L</div>
            <span className="font-bold">Logistika</span>
          </Link>
          <h1 className="text-2xl font-bold mb-1">{title}</h1>
          {subtitle && <p className="text-text-soft mb-6">{subtitle}</p>}
          {children}
          {footer && <div className="mt-6 text-sm text-text-soft text-center">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
