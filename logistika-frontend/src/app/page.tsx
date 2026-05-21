"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight, Truck, ShieldCheck, Map, Bell, Sparkles,
  Zap, Clock, Star, ChevronRight, Navigation, Package,
  CheckCircle2, MapPin, Phone, MessageCircle, Heart,
} from "lucide-react";
import { useAuth, rolePath } from "@/store/auth";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function HomePage() {
  const router = useRouter();
  const { user, hydrate, hydrated } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => {
    if (hydrated && user) router.replace(rolePath(user.role));
  }, [hydrated, user, router]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-bg mesh-bg overflow-x-hidden">
      <Header scrolled={scrolled} />
      <Hero />
      <Stats />
      <Features />
      <HowItWorks />
      <RoleCallouts />
      <FinalCTA />
      <Footer />
    </div>
  );
}

function Header({ scrolled }: { scrolled: boolean }) {
  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-200 ${
        scrolled ? "bg-surface/80 backdrop-blur-xl border-b border-border" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white font-bold shadow-card">
            L
          </div>
          <div className="font-extrabold tracking-tight">Logistika</div>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="hidden sm:inline-flex">
            <Button variant="ghost">Kirish</Button>
          </Link>
          <Link href="/register/customer">
            <Button>Boshlash</Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative max-w-7xl mx-auto px-4 lg:px-8 pt-12 lg:pt-20 pb-12 lg:pb-24">
      <div className="grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6 animate-bounceIn">
          <span className="inline-flex items-center gap-2 badge-brand">
            <Sparkles className="h-3.5 w-3.5" /> MVP — Bepul foydalaning
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight">
            Yetkazib berish endi{" "}
            <span className="bg-gradient-to-r from-brand-600 via-accent-500 to-brand-600 bg-clip-text text-transparent bg-gradient-animated">
              soniyalar masalasi
            </span>
          </h1>
          <p className="text-base sm:text-lg text-text-soft max-w-xl">
            Eng yaqin kuryer, real-time GPS kuzatuv, avtomatik narx hisoblash. Bir nechta bosishda
            yuk yo'lga tushadi — siz esa xotirjam ish bilan shug'ullanasiz.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register/customer">
              <Button size="lg" className="group">
                Mijoz sifatida boshlash
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/register/courier">
              <Button size="lg" variant="secondary">
                <Truck className="h-4 w-4" /> Kuryer bo'lish
              </Button>
            </Link>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <div className="flex -space-x-2">
              {["from-brand-500 to-accent-500", "from-emerald-500 to-teal-500", "from-amber-500 to-orange-500"].map((g, i) => (
                <div key={i} className={`h-9 w-9 rounded-full bg-gradient-to-br ${g} ring-2 ring-bg`} />
              ))}
            </div>
            <div>
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}
              </div>
              <div className="text-xs text-text-soft">Yetkazma — 30 daqiqada</div>
            </div>
          </div>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="relative h-[420px] lg:h-[520px]">
      <div className="absolute inset-0 bg-gradient-to-br from-brand-500/25 via-accent-500/20 to-transparent rounded-[2rem] blur-2xl" />

      {/* Asosiy karta */}
      <div className="absolute inset-x-4 top-8 lg:top-16 card p-5 shadow-elevated animate-bounceIn z-10" style={{ animationDelay: "100ms" }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-white flex items-center justify-center shadow-card">
            <Package className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold leading-tight">Kuchli ovqat</div>
            <div className="text-xs text-text-mute font-mono">#247-198</div>
          </div>
          <span className="inline-flex items-center gap-1.5 badge-success">
            <span className="live-dot" /> Yo'lda
          </span>
        </div>
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-success-500" />
            <span className="truncate">Amir Temur ko'chasi 15</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-danger-500" />
            <span className="truncate">Tinchlik ko'chasi 42</span>
          </div>
        </div>
        <div className="flex items-center gap-1 mt-4">
          {[1, 1, 1, 0, 0].map((on, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${on ? "bg-gradient-to-r from-brand-500 to-accent-500" : "bg-surface-2"}`}
            />
          ))}
        </div>
        <div className="flex items-center justify-between mt-2 text-xs">
          <span className="font-medium text-brand-700">Yuk olindi</span>
          <span className="text-text-mute">~12 daqiqa</span>
        </div>
      </div>

      {/* Mini karta — kuryer */}
      <div className="absolute right-6 lg:right-2 top-2 lg:top-4 card px-4 py-3 flex items-center gap-2 shadow-card animate-bounceIn z-20" style={{ animationDelay: "240ms" }}>
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center text-xs font-bold">
          K
        </div>
        <div className="text-sm">
          <div className="font-semibold leading-tight">Komron K.</div>
          <div className="text-[11px] text-text-mute">Online · 1.2 km</div>
        </div>
        <span className="live-dot" />
      </div>

      {/* Mini karta — narx */}
      <div className="absolute left-2 bottom-12 lg:bottom-20 card px-4 py-3 shadow-card animate-bounceIn z-20" style={{ animationDelay: "360ms" }}>
        <div className="text-xs text-text-mute">Avtomatik narx</div>
        <div className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-brand-600 to-accent-500 bg-clip-text text-transparent">
          26 760 so'm
        </div>
      </div>

      {/* Mini karta — push */}
      <div className="absolute right-2 bottom-4 card px-4 py-3 flex items-center gap-3 shadow-card animate-bounceIn z-20 max-w-[260px]" style={{ animationDelay: "480ms" }}>
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shrink-0">
          <Bell className="h-4 w-4" />
        </div>
        <div className="text-sm min-w-0">
          <div className="font-semibold leading-tight truncate">Kuryer keldi</div>
          <div className="text-[11px] text-text-mute">Hozirgina</div>
        </div>
      </div>

      {/* Markazdagi animatsiyali truck */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative">
          <div className="absolute inset-0 bg-brand-500/30 blur-3xl rounded-full" />
          <Truck className="relative h-32 w-32 lg:h-40 lg:w-40 text-brand-500/30 animate-floaty" strokeWidth={1.2} />
        </div>
      </div>
    </div>
  );
}

function Stats() {
  const items = [
    { value: "<5", label: "daqiqa", hint: "Kuryer kelishigacha" },
    { value: "100%", label: "GPS kuzatuv", hint: "Real vaqtda" },
    { value: "24/7", label: "Aktiv", hint: "Har kuni xizmatdamiz" },
    { value: "0 so'm", label: "ro'yxat", hint: "Bepul boshlang" },
  ];
  return (
    <section className="max-w-7xl mx-auto px-4 lg:px-8 py-8 lg:py-12">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 stagger">
        {items.map((s) => (
          <div key={s.label} className="card p-5 text-center lift">
            <div className="text-3xl lg:text-4xl font-extrabold bg-gradient-to-br from-brand-600 to-accent-500 bg-clip-text text-transparent tracking-tight">
              {s.value}
            </div>
            <div className="text-sm font-semibold mt-1">{s.label}</div>
            <div className="text-xs text-text-mute">{s.hint}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: <Map className="h-5 w-5" />,
      title: "Eng qisqa yo'l",
      body: "OSRM bilan optimal yo'nalish — kuryer eng qisqa marshrutda yetkazadi.",
      tone: "from-brand-500 to-accent-500",
    },
    {
      icon: <Navigation className="h-5 w-5" />,
      title: "Eng yaqin kuryer",
      body: "GPS asosida xaritada eng yaqin online kuryer avtomatik tanlanadi.",
      tone: "from-emerald-500 to-teal-500",
    },
    {
      icon: <Zap className="h-5 w-5" />,
      title: "Tezkor narx",
      body: "Buyurtma ma'lumotlarini kiritsangiz darhol masofa va narxni ko'rasiz.",
      tone: "from-amber-500 to-orange-500",
    },
    {
      icon: <Bell className="h-5 w-5" />,
      title: "Real-time bildirishnoma",
      body: "WebSocket + Web Push — buyurtma holati o'zgarganda darhol xabar olasiz.",
      tone: "from-rose-500 to-pink-500",
    },
    {
      icon: <ShieldCheck className="h-5 w-5" />,
      title: "Email tasdiqlash",
      body: "Xavfsiz ro'yxat — har bir hisob email orqali tasdiqlanadi.",
      tone: "from-sky-500 to-cyan-500",
    },
    {
      icon: <MessageCircle className="h-5 w-5" />,
      title: "Eskalatsiya",
      body: "Kuryer ma'lumotda nomuvofiqlik aniqlasa, dispetcher orqali tezda tuzatiladi.",
      tone: "from-violet-500 to-fuchsia-500",
    },
  ];
  return (
    <section className="max-w-7xl mx-auto px-4 lg:px-8 py-12 lg:py-20">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="badge-brand">Imkoniyatlar</span>
        <h2 className="text-3xl lg:text-4xl font-extrabold mt-3 tracking-tight">
          Mukammal logistika tizimida bo'lishi kerak bo'lgan{" "}
          <span className="bg-gradient-to-r from-brand-600 to-accent-500 bg-clip-text text-transparent">hamma narsa</span>
        </h2>
        <p className="text-text-soft mt-3">
          Mijoz, kuryer, dispetcher va admin uchun alohida moslashtirilgan oqimlar.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
        {items.map((f) => (
          <div key={f.title} className="card p-6 lift group">
            <div
              className={`h-12 w-12 rounded-2xl text-white flex items-center justify-center bg-gradient-to-br ${f.tone} shadow-card mb-4 group-hover:scale-110 transition-transform`}
            >
              {f.icon}
            </div>
            <div className="font-bold text-lg leading-tight">{f.title}</div>
            <div className="text-sm text-text-soft mt-1.5 leading-relaxed">{f.body}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: <MapPin className="h-5 w-5" />,
      title: "Manzilni tanlang",
      body: "Xaritadan olib ketish va yetkazish nuqtalarini bossangiz, manzil avtomatik to'ldiriladi.",
    },
    {
      icon: <Sparkles className="h-5 w-5" />,
      title: "Narxni darhol ko'ring",
      body: "Eng qisqa yo'l + og'irlik bo'yicha narx soniyalarda hisoblanadi.",
    },
    {
      icon: <Truck className="h-5 w-5" />,
      title: "Kuryer keladi",
      body: "Eng yaqin kuryer biriktiriladi va siz xaritada kuzatib turasiz.",
    },
    {
      icon: <CheckCircle2 className="h-5 w-5" />,
      title: "Yetkazildi",
      body: "Kuryer manzilga yetganda darhol bildirishnoma keladi.",
    },
  ];
  return (
    <section className="max-w-7xl mx-auto px-4 lg:px-8 py-12 lg:py-20">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="badge-success">Qanday ishlaydi</span>
        <h2 className="text-3xl lg:text-4xl font-extrabold mt-3 tracking-tight">
          4 ta sodda qadam
        </h2>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 stagger">
        {steps.map((s, i) => (
          <div key={s.title} className="card p-5 relative lift">
            <div className="absolute -top-3 -right-3 h-8 w-8 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white flex items-center justify-center font-bold text-sm shadow-card">
              {i + 1}
            </div>
            <div className="h-11 w-11 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center mb-3">
              {s.icon}
            </div>
            <div className="font-bold leading-tight">{s.title}</div>
            <div className="text-sm text-text-soft mt-1.5 leading-relaxed">{s.body}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function RoleCallouts() {
  const cards = [
    {
      title: "Mijoz",
      body: "Bir nechta bosishda buyurtma bering, real vaqtda kuzatib boring va kuryer kelishini kuting.",
      tone: "from-brand-500 via-brand-600 to-accent-500",
      href: "/register/customer",
      cta: "Mijoz sifatida ro'yxat",
      icon: <Heart className="h-6 w-6" />,
    },
    {
      title: "Kuryer",
      body: "Mashinada qulay UI, katta tugmalar, optimal yo'nalish va daromad statistikasi.",
      tone: "from-emerald-500 via-emerald-600 to-teal-500",
      href: "/register/courier",
      cta: "Kuryer bo'lib ishlash",
      icon: <Truck className="h-6 w-6" />,
    },
  ];
  return (
    <section className="max-w-7xl mx-auto px-4 lg:px-8 py-12 lg:py-20">
      <div className="grid lg:grid-cols-2 gap-4 stagger">
        {cards.map((c) => (
          <Link
            key={c.title}
            href={c.href}
            className={`relative overflow-hidden rounded-3xl p-7 lg:p-9 text-white bg-gradient-to-br ${c.tone} bg-gradient-animated shadow-elevated lift group`}
          >
            <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
              <div className="h-48 w-48">{c.icon}</div>
            </div>
            <div className="relative z-10">
              <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mb-4">
                {c.icon}
              </div>
              <div className="text-2xl font-extrabold tracking-tight">{c.title}</div>
              <p className="text-white/90 mt-2 max-w-sm">{c.body}</p>
              <div className="inline-flex items-center gap-2 mt-5 font-semibold">
                {c.cta} <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="max-w-7xl mx-auto px-4 lg:px-8 py-12 lg:py-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-accent-600 bg-gradient-animated text-white p-8 lg:p-14 text-center shadow-elevated">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur rounded-full px-3 py-1 text-sm">
            <Sparkles className="h-4 w-4" /> Birinchi buyurtma sizga
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-4 tracking-tight">
            Buyurtma bering — kuryer 5 daqiqada
          </h2>
          <p className="text-white/85 mt-3 max-w-xl mx-auto">
            Ro'yxatdan o'tish bepul. Email orqali tasdiqlang va birinchi yetkazmangizni hozir qiling.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
            <Link href="/register/customer">
              <button className="inline-flex items-center gap-2 bg-white text-brand-700 font-bold px-6 py-3 rounded-2xl hover:bg-white/90 active:scale-[0.97] transition-all shadow-lg">
                Bepul boshlash <ArrowRight className="h-4 w-4" />
              </button>
            </Link>
            <Link href="/login" className="text-white/90 underline-offset-4 hover:underline">
              Hisobim bor
            </Link>
          </div>
        </div>
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle at 90% 10%, white 1.2px, transparent 1.2px)",
            backgroundSize: "26px 26px",
          }}
        />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-text-mute">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white text-xs font-bold">L</div>
          <span>© {new Date().getFullYear()} Logistika. Barcha huquqlar himoyalangan.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="hover:text-text">Kirish</Link>
          <Link href="/register/customer" className="hover:text-text">Mijoz</Link>
          <Link href="/register/courier" className="hover:text-text">Kuryer</Link>
        </div>
      </div>
    </footer>
  );
}
