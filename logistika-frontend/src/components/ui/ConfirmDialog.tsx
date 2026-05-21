"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { AlertTriangle, HelpCircle, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

type Tone = "default" | "danger" | "warning";

interface ConfirmOptions {
  title: string;
  body?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: Tone;
  icon?: ReactNode;
}

type Resolver = (ok: boolean) => void;

interface ConfirmCtx {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const Ctx = createContext<ConfirmCtx | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [closing, setClosing] = useState(false);
  const resolverRef = useRef<Resolver | null>(null);

  const close = useCallback(
    (result: boolean) => {
      resolverRef.current?.(result);
      resolverRef.current = null;
      setClosing(true);
      setTimeout(() => {
        setOpts(null);
        setClosing(false);
      }, 160);
    },
    []
  );

  const confirm = useCallback<ConfirmCtx["confirm"]>((next) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current?.(false);
      resolverRef.current = resolve;
      setOpts(next);
    });
  }, []);

  useEffect(() => {
    if (!opts) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close(false);
      if (e.key === "Enter") close(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opts, close]);

  return (
    <Ctx.Provider value={{ confirm }}>
      {children}
      {opts && (
        <div
          className={cn(
            "fixed inset-0 z-[200] flex items-center justify-center p-4",
            closing ? "" : "animate-fadeIn"
          )}
        >
          <div
            className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm"
            onClick={() => close(false)}
          />
          <Dialog opts={opts} closing={closing} onResolve={close} />
        </div>
      )}
    </Ctx.Provider>
  );
}

function Dialog({
  opts,
  closing,
  onResolve,
}: {
  opts: ConfirmOptions;
  closing: boolean;
  onResolve: (ok: boolean) => void;
}) {
  const tone: Tone = opts.tone ?? "default";
  const accent = {
    default: { bg: "bg-brand-100", text: "text-brand-700", btn: "primary" as const, defaultIcon: <HelpCircle /> },
    danger: { bg: "bg-rose-100", text: "text-rose-700", btn: "danger" as const, defaultIcon: <Trash2 /> },
    warning: { bg: "bg-amber-100", text: "text-amber-700", btn: "primary" as const, defaultIcon: <AlertTriangle /> },
  }[tone];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={cn(
        "relative w-full max-w-md bg-surface rounded-2xl shadow-elevated border border-border overflow-hidden",
        closing ? "" : "animate-modalIn"
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6">
        <div
          className={cn(
            "h-14 w-14 rounded-2xl flex items-center justify-center mx-auto mb-4",
            accent.bg,
            accent.text
          )}
        >
          {opts.icon ?? accent.defaultIcon}
        </div>
        <h3 className="text-lg font-bold text-center">{opts.title}</h3>
        {opts.body && (
          <p className="text-sm text-text-soft text-center mt-2 leading-relaxed">{opts.body}</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 p-4 border-t border-border bg-surface-2/40">
        <Button variant="secondary" onClick={() => onResolve(false)}>
          {opts.cancelText ?? "Bekor"}
        </Button>
        <Button variant={accent.btn} onClick={() => onResolve(true)} autoFocus>
          {opts.confirmText ?? "Tasdiqlash"}
        </Button>
      </div>
    </div>
  );
}

export function useConfirm() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useConfirm must be used inside ConfirmProvider");
  return ctx.confirm;
}
