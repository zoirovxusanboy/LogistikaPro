"use client";

import { useEffect, useState } from "react";
import { admin } from "@/lib/services";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FullPageSpinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { ApiError } from "@/lib/api";
import { formatRelative } from "@/lib/utils";
import type { UserPublic, UserRole } from "@/types/api";

const ROLE_TABS: { key: UserRole | "all"; label: string }[] = [
  { key: "all", label: "Barchasi" },
  { key: "customer", label: "Mijozlar" },
  { key: "courier", label: "Kuryerlar" },
  { key: "dispatcher", label: "Dispetcherlar" },
  { key: "admin", label: "Adminlar" },
];

export default function AdminUsersPage() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [users, setUsers] = useState<UserPublic[] | null>(null);
  const [tab, setTab] = useState<UserRole | "all">("all");

  function reload() {
    admin
      .listUsers(tab === "all" ? undefined : tab)
      .then(setUsers)
      .catch(() => setUsers([]));
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function toggle(id: number, current: boolean) {
    try {
      await admin.toggleActive(id, !current);
      toast({ variant: "success", title: !current ? "Faollashtirildi" : "Bloklandi" });
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: msg });
    }
  }

  async function del(id: number) {
    const target = users?.find((u) => u.id === id);
    const ok = await confirm({
      title: "Foydalanuvchini o'chirish?",
      body: target
        ? `${target.first_name} ${target.last_name || ""} (${target.email}) tizimdan butunlay o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
        : "Bu amalni qaytarib bo'lmaydi.",
      confirmText: "Ha, o'chirish",
      cancelText: "Bekor",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await admin.deleteUser(id);
      toast({ variant: "success", title: "O'chirildi" });
      reload();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Xatolik";
      toast({ variant: "error", title: msg });
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Foydalanuvchilar</h1>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {ROLE_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-surface-2 text-text-soft hover:bg-border"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {users === null ? (
        <FullPageSpinner />
      ) : (
        <div className="card p-0 overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-surface-2 text-text-soft text-xs uppercase">
              <tr>
                <th className="text-left p-3">Foydalanuvchi</th>
                <th className="text-left p-3">Email</th>
                <th className="text-left p-3">Rol</th>
                <th className="text-left p-3">Holat</th>
                <th className="text-left p-3">Yaratilgan</th>
                <th className="text-right p-3">Amallar</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-text-mute">Hech narsa yo'q</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="border-t border-border">
                    <td className="p-3 font-medium">{u.first_name} {u.last_name || ""}</td>
                    <td className="p-3 text-text-soft">{u.email}</td>
                    <td className="p-3 capitalize">{u.role}</td>
                    <td className="p-3">
                      <Badge variant={u.is_active ? "success" : "danger"}>
                        {u.is_active ? "Faol" : "Bloklangan"}
                      </Badge>
                    </td>
                    <td className="p-3 text-text-mute text-xs">{formatRelative(u.created_at)}</td>
                    <td className="p-3 text-right">
                      <div className="inline-flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => toggle(u.id, u.is_active)}>
                          {u.is_active ? "Blok" : "Faol"}
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => del(u.id)}>O'chirish</Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
