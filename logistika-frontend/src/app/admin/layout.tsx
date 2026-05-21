"use client";

import { ReactNode } from "react";
import { LayoutDashboard, BarChart3, Users, UserPlus, User } from "lucide-react";
import { AppShell, NavItem } from "@/components/layout/AppShell";

const nav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/admin/stats", label: "Statistika", icon: <BarChart3 className="h-4 w-4" /> },
  { href: "/admin/users", label: "Foydalanuvchilar", icon: <Users className="h-4 w-4" /> },
  { href: "/admin/staff", label: "Yangi xodim", icon: <UserPlus className="h-4 w-4" /> },
  { href: "/admin/profile", label: "Profil", icon: <User className="h-4 w-4" /> },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AppShell title="Admin paneli" nav={nav}>{children}</AppShell>;
}
