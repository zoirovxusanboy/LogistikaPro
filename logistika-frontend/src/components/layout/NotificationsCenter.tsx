"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  X,
  CheckCheck,
  Truck,
  Package,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { notifications as notifApi } from "@/lib/services";
import type { NotificationItem } from "@/types/api";
import { cn, formatRelative } from "@/lib/utils";

const TYPE_ICON: Record<string, { Icon: typeof Bell; color: string; bg: string }> = {
  order_assigned: {
    Icon: Truck,
    color: "text-brand-700",
    bg: "bg-gradient-to-br from-brand-100 to-brand-200 dark:from-brand-900 dark:to-brand-800 dark:text-brand-200",
  },
  order_status: {
    Icon: Package,
    color: "text-accent-700",
    bg: "bg-gradient-to-br from-accent-100 to-accent-200 dark:from-accent-900 dark:to-accent-800 dark:text-accent-200",
  },
  courier_activation: {
    Icon: UserCheck,
    color: "text-emerald-700",
    bg: "bg-gradient-to-br from-emerald-100 to-emerald-200 dark:from-emerald-900 dark:to-emerald-800 dark:text-emerald-200",
  },
  dispatcher_alert: {
    Icon: AlertCircle,
    color: "text-rose-700",
    bg: "bg-gradient-to-br from-rose-100 to-rose-200 dark:from-rose-900 dark:to-rose-800 dark:text-rose-200",
  },
  generic: {
    Icon: Bell,
    color: "text-text-soft",
    bg: "bg-surface-2",
  },
};

function iconFor(type: string) {
  return TYPE_ICON[type] || TYPE_ICON.generic;
}

export function NotificationsCenter() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    function refresh() {
      notifApi
        .list()
        .then((r) => {
          if (!cancelled) setItems(r);
        })
        .catch(() => {});
    }
    refresh();
    const id = setInterval(refresh, 25000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = items.filter((n) => !n.is_read).length;

  async function markOne(id: number) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, is_read: true } : x)));
    try {
      await notifApi.markRead(id);
    } catch {
      // jim
    }
  }

  async function markAll() {
    if (unread === 0) return;
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
    try {
      await notifApi.markAllRead();
    } catch {
      // jim
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative h-10 w-10 rounded-xl flex items-center justify-center transition-colors",
          open
            ? "bg-brand-50 text-brand-700 dark:bg-brand-950"
            : "hover:bg-surface-2 text-text-soft hover:text-text"
        )}
        aria-label="Bildirishnomalar"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-5 min-w-5 px-1 rounded-full bg-gradient-to-br from-danger-500 to-rose-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-surface shadow-sm">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Mobile backdrop */}
          <div
            className="sm:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm animate-fadeIn"
            onClick={() => setOpen(false)}
          />
          <div
            className={cn(
              "z-50 overflow-hidden rounded-3xl bg-surface border border-border shadow-elevated animate-slideUp",
              // Mobile: bottom sheet
              "fixed inset-x-3 bottom-3 max-h-[80vh] sm:max-h-[70vh]",
              // Desktop: dropdown
              "sm:absolute sm:inset-auto sm:right-0 sm:bottom-auto sm:top-12 sm:w-[24rem] sm:max-h-[80vh]"
            )}
          >
            {/* Header gradient */}
            <div className="relative px-5 pt-4 pb-3 bg-gradient-to-r from-brand-600 via-accent-600 to-brand-500 text-white">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                <div className="font-semibold text-base">Bildirishnomalar</div>
                {unread > 0 && (
                  <span className="ml-auto bg-white/20 backdrop-blur rounded-full px-2 py-0.5 text-[11px] font-semibold">
                    {unread} yangi
                  </span>
                )}
                {unread === 0 && <div className="ml-auto" />}
                <button
                  onClick={() => setOpen(false)}
                  className="sm:hidden text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
                  aria-label="Yopish"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <div className="text-xs text-white/85">
                  {items.length === 0
                    ? "Hozircha hech narsa yo'q"
                    : `${items.length} ta xabar`}
                </div>
                {unread > 0 && (
                  <button
                    onClick={markAll}
                    className="inline-flex items-center gap-1 text-[11px] font-medium bg-white/15 hover:bg-white/25 backdrop-blur rounded-lg px-2.5 py-1 transition-colors"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Hammasini o'qildi
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="overflow-auto max-h-[calc(80vh-5rem)] sm:max-h-[55vh]">
              {items.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto h-14 w-14 rounded-2xl bg-surface-2 flex items-center justify-center text-text-mute mb-3">
                    <BellOff className="h-7 w-7" />
                  </div>
                  <div className="font-medium text-text">Bo'sh</div>
                  <div className="text-sm text-text-mute mt-0.5">
                    Yangi xabarlar shu yerda paydo bo'ladi
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {items.map((n) => {
                    const { Icon, color, bg } = iconFor(n.type);
                    return (
                      <li
                        key={n.id}
                        onClick={() => !n.is_read && markOne(n.id)}
                        className={cn(
                          "relative flex gap-3 px-4 py-3 cursor-pointer transition-colors",
                          n.is_read
                            ? "hover:bg-surface-2"
                            : "bg-brand-50/60 dark:bg-brand-950/40 hover:bg-brand-100/70"
                        )}
                      >
                        {!n.is_read && (
                          <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-surface" />
                        )}
                        <div
                          className={cn(
                            "h-10 w-10 rounded-xl flex items-center justify-center shrink-0",
                            bg,
                            color
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div
                            className={cn(
                              "text-sm leading-snug",
                              n.is_read ? "font-medium text-text" : "font-semibold text-text"
                            )}
                          >
                            {n.title}
                          </div>
                          {n.body && (
                            <div className="text-xs text-text-soft mt-0.5 line-clamp-2 break-words">
                              {n.body}
                            </div>
                          )}
                          <div className="text-[11px] text-text-mute mt-1">
                            {formatRelative(n.created_at)}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
