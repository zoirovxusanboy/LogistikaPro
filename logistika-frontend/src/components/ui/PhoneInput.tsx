"use client";

import { forwardRef } from "react";
import { Input } from "./Input";

interface Props {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  error?: string;
}

const PHONE_RE = /[^\d+\s\-()]/g;

function normalize(raw: string): string {
  let cleaned = raw.replace(PHONE_RE, "");
  // faqat birinchi `+` belgisiga ruxsat
  if (cleaned.indexOf("+") > 0) {
    cleaned = (cleaned[0] === "+" ? "+" : "") + cleaned.replace(/\+/g, "");
  }
  return cleaned;
}

export const PhoneInput = forwardRef<HTMLInputElement, Props>(function PhoneInput(
  { value, onChange, label, id, required, placeholder = "+998 90 123 45 67", hint, error },
  ref
) {
  return (
    <Input
      ref={ref}
      id={id}
      label={label}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      pattern="^\+?[0-9\s\-()]{6,20}$"
      maxLength={20}
      placeholder={placeholder}
      required={required}
      hint={hint ?? "Faqat raqam, +, bo'sh joy yoki - qabul qilinadi"}
      error={error}
      value={value}
      onChange={(e) => onChange(normalize(e.target.value))}
      onKeyDown={(e) => {
        if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !/[\d+\s\-()]/.test(e.key)
        ) {
          e.preventDefault();
        }
      }}
    />
  );
});
