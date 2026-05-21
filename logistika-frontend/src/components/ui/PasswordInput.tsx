"use client";

import { forwardRef, InputHTMLAttributes, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  error?: string;
  hint?: string;
  withIcon?: boolean;
}

export const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput(
  { label, error, hint, className, id, withIcon = true, ...rest },
  ref
) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="label">
          {label}
        </label>
      )}
      <div className="relative">
        {withIcon && (
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-mute pointer-events-none" />
        )}
        <input
          ref={ref}
          id={id}
          type={show ? "text" : "password"}
          className={cn(
            "input",
            withIcon && "pl-10",
            "pr-11",
            error && "border-danger-500 focus:border-danger-500",
            className
          )}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          tabIndex={-1}
          aria-label={show ? "Parolni yashirish" : "Parolni ko'rsatish"}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text-mute hover:text-text hover:bg-surface-2 transition-colors"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error ? (
        <p className="text-sm text-danger-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-mute">{hint}</p>
      ) : null}
    </div>
  );
});
