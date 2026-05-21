"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { useAuth, rolePath } from "@/store/auth";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NotificationsCenter } from "@/components/layout/NotificationsCenter";
import { staticUrl } from "@/lib/api";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

export function AppShell({
  title,
  nav,
  children,
  mobileBottomNav = false,
  topBarSlot,
}: {
  title: string;
  nav: NavItem[];
  children: ReactNode;
  /** Mobil ekranda pastki nav ishlatilsa: kontentga pastdan qo'shimcha padding qo'shadi va header'dagi gamburger tugmasi olib tashlanadi. */
  mobileBottomNav?: boolean;
  topBarSlot?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hydrate, hydrated, logout } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
  }, [hydrated, user, router]);

  if (!hydrated || !user) return null;

  const profileHref = `${rolePath(user.role)}/profile`;

  return (
    <div className="min-h-screen bg-bg mesh-bg flex">
      <aside
        className={cn(
          "fixed lg:sticky lg:top-0 top-0 left-0 z-40 w-72 h-screen bg-surface border-r border-border transition-transform duration-200 lg:translate-x-0 flex flex-col",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-16 shrink-0 flex items-center gap-2 px-5 border-b border-border">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white font-bold shadow-card">L</div>
          <div className="min-w-0">
            <div className="font-bold text-sm leading-tight">Logistika</div>
            <div className="text-xs text-text-mute capitalize truncate">{title}</div>
          </div>
        </div>
        <nav className="flex-1 min-h-0 p-3 space-y-1 overflow-auto">
          {nav.map((item) => {
            const active = pathname === item.href || (item.href !== rolePath(user.role) && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                  active
                    ? "bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-card"
                    : "text-text-soft hover:bg-surface-2 hover:text-text hover:translate-x-0.5"
                )}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="shrink-0 p-3 border-t border-border bg-surface">
          <Link
            href={profileHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-surface-2 transition-colors group"
          >
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-white flex items-center justify-center font-semibold shrink-0 ring-2 ring-transparent group-hover:ring-brand-200 dark:group-hover:ring-brand-800 transition-all overflow-hidden">
              {user.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={staticUrl(user.avatar_url)} alt="" className="h-full w-full object-cover" />
              ) : (
                user.first_name[0]
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{user.first_name} {user.last_name || ""}</div>
              <div className="text-xs text-text-mute capitalize">{user.role}</div>
            </div>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                logout();
                router.replace("/login");
              }}
              className="text-text-mute hover:text-danger-600 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 shrink-0"
              title="Chiqish"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </Link>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setOpen(false)} />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 bg-surface/80 backdrop-blur-xl border-b border-border flex items-center px-3 sm:px-4 gap-2 sm:gap-3">
          {!mobileBottomNav && (
            <button
              onClick={() => setOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg hover:bg-surface-2"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
          <div className="text-sm text-text-mute hidden sm:block">{title}</div>
          {topBarSlot && <div className="flex-1 min-w-0">{topBarSlot}</div>}
          {!topBarSlot && <div className="flex-1" />}
          <ThemeToggle />
          <NotificationsCenter />
        </header>
        <main
          className={cn(
            "flex-1 px-4 py-6 lg:px-8 lg:py-8 max-w-7xl w-full mx-auto",
            mobileBottomNav && "pb-24 lg:pb-8"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
