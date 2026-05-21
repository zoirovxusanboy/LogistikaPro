"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "success" | "error" | "info";

interface ToastItem {
  id: number;
  variant: Variant;
  title: string;
  body?: string;
  duration: number;
}

interface ToastCtx {
  toast: (input: { variant?: Variant; title: string; body?: string; duration?: number }) => void;
}

const ToastContext = createContext<ToastCtx | null>(null);

let _id = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback<ToastCtx["toast"]>(
    ({ variant = "info", title, body, duration = 4500 }) => {
      const id = _id++;
      setItems((prev) => [...prev, { id, variant, title, body, duration }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-3 max-w-sm w-[calc(100%-2rem)] sm:w-96">
        {items.map((t) => (
          <ToastView key={t.id} item={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const TONES: Record<
  Variant,
  { ring: string; iconBg: string; iconText: string; bar: string; icon: typeof CheckCircle2 }
> = {
  success: {
    ring: "ring-success-500/30",
    iconBg: "bg-gradient-to-br from-success-500 to-emerald-600",
    iconText: "text-white",
    bar: "from-success-500 to-emerald-400",
    icon: CheckCircle2,
  },
  error: {
    ring: "ring-danger-500/30",
    iconBg: "bg-gradient-to-br from-danger-500 to-rose-600",
    iconText: "text-white",
    bar: "from-danger-500 to-rose-400",
    icon: AlertCircle,
  },
  info: {
    ring: "ring-brand-500/30",
    iconBg: "bg-gradient-to-br from-brand-500 to-accent-500",
    iconText: "text-white",
    bar: "from-brand-500 to-accent-500",
    icon: Info,
  },
};

function ToastView({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const tone = TONES[item.variant];
  const Icon = tone.icon;
  const [closing, setClosing] = useState(false);

  function handleClose() {
    setClosing(true);
    setTimeout(onClose, 180);
  }

  return (
    <div
      className={cn(
        "pointer-events-auto relative overflow-hidden rounded-2xl bg-surface/95 backdrop-blur-xl border border-border shadow-elevated ring-4 transition-all",
        tone.ring,
        closing ? "animate-toastOut" : "animate-toastIn"
      )}
    >
      <div className="flex items-start gap-3 p-4 pr-3">
        <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center shrink-0", tone.iconBg, tone.iconText)}>
          <Icon className="h-5 w-5" strokeWidth={2.4} />
        </div>
        <div className="flex-1 min-w-0 pt-0.5">
          <div className="font-semibold text-text leading-tight">{item.title}</div>
          {item.body && (
            <div className="text-sm text-text-soft mt-1 leading-snug break-words">{item.body}</div>
          )}
        </div>
        <button
          onClick={handleClose}
          className="text-text-mute hover:text-text p-1.5 rounded-lg hover:bg-surface-2 shrink-0"
          aria-label="Yopish"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div
        className={cn("absolute bottom-0 left-0 h-1 bg-gradient-to-r origin-left", tone.bar)}
        style={{
          animation: `toastBar ${item.duration}ms linear forwards`,
          width: "100%",
        }}
      />
      <style jsx>{`
        @keyframes toastBar {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
