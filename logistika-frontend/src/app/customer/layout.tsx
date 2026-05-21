"use client";

import { ReactNode } from "react";
import { Home, Plus, ListOrdered, User } from "lucide-react";
import { AppShell, NavItem } from "@/components/layout/AppShell";
import { MobileNav, MobileNavItem } from "@/components/layout/MobileNav";

const sidebarNav: NavItem[] = [
  { href: "/customer", label: "Bosh sahifa", icon: <Home className="h-4 w-4" /> },
  { href: "/customer/new-order", label: "Yangi buyurtma", icon: <Plus className="h-4 w-4" /> },
  { href: "/customer/orders", label: "Buyurtmalarim", icon: <ListOrdered className="h-4 w-4" /> },
  { href: "/customer/profile", label: "Profil", icon: <User className="h-4 w-4" /> },
];

const bottomNav: MobileNavItem[] = [
  { href: "/customer", label: "Bosh", icon: <Home className="h-5 w-5" /> },
  { href: "/customer/new-order", label: "Buyurtma", icon: <Plus className="h-5 w-5" /> },
  { href: "/customer/orders", label: "Tarix", icon: <ListOrdered className="h-5 w-5" /> },
  { href: "/customer/profile", label: "Profil", icon: <User className="h-5 w-5" /> },
];

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppShell title="Mijoz" nav={sidebarNav} mobileBottomNav>
        {children}
      </AppShell>
      <MobileNav items={bottomNav} />
    </>
  );
}
