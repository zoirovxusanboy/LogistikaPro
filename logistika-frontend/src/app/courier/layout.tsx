"use client";

import { ReactNode } from "react";
import { Truck, History, User } from "lucide-react";
import { AppShell, NavItem } from "@/components/layout/AppShell";
import { MobileNav, MobileNavItem } from "@/components/layout/MobileNav";

const sidebarNav: NavItem[] = [
  { href: "/courier", label: "Faol buyurtmalar", icon: <Truck className="h-4 w-4" /> },
  { href: "/courier/history", label: "Tarix", icon: <History className="h-4 w-4" /> },
  { href: "/courier/profile", label: "Profil", icon: <User className="h-4 w-4" /> },
];

const bottomNav: MobileNavItem[] = [
  { href: "/courier", label: "Faol", icon: <Truck className="h-5 w-5" /> },
  { href: "/courier/history", label: "Tarix", icon: <History className="h-5 w-5" /> },
  { href: "/courier/profile", label: "Profil", icon: <User className="h-5 w-5" /> },
];

export default function CourierLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppShell title="Kuryer" nav={sidebarNav} mobileBottomNav>
        {children}
      </AppShell>
      <MobileNav items={bottomNav} />
    </>
  );
}
