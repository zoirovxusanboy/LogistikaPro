"use client";

import { ReactNode } from "react";
import { LayoutDashboard, Package, Users, UserCheck, User } from "lucide-react";
import { AppShell, NavItem } from "@/components/layout/AppShell";

const nav: NavItem[] = [
  { href: "/dispatcher", label: "Bosh sahifa", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/dispatcher/orders", label: "Buyurtmalar", icon: <Package className="h-4 w-4" /> },
  { href: "/dispatcher/couriers", label: "Kuryerlar", icon: <Users className="h-4 w-4" /> },
  { href: "/dispatcher/activations", label: "Aktivatsiyalar", icon: <UserCheck className="h-4 w-4" /> },
  { href: "/dispatcher/profile", label: "Profil", icon: <User className="h-4 w-4" /> },
];

export default function DispatcherLayout({ children }: { children: ReactNode }) {
  return <AppShell title="Dispetcher paneli" nav={nav}>{children}</AppShell>;
}
