"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MobileNavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

export function MobileNav({ items }: { items: MobileNavItem[] }) {
  const pathname = usePathname();

  function isActive(href: string): boolean {
    if (pathname === href) return true;
    if (href === "/customer" || href === "/courier") return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-xl border-t border-border shadow-[0_-2px_24px_rgba(15,23,42,0.06)]"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.25rem)" }}
    >
      <div className="grid grid-flow-col auto-cols-fr">
        {items.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 py-2.5 px-1 transition-colors",
                active ? "text-brand-600" : "text-text-mute hover:text-text"
              )}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 h-1 w-10 rounded-b-full bg-gradient-to-r from-brand-500 to-accent-500" />
              )}
              <span className={cn("transition-transform", active && "scale-110")}>{item.icon}</span>
              <span className={cn("text-[11px] font-medium leading-none", active && "font-semibold")}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
