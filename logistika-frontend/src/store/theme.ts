"use client";

import { useEffect, useState } from "react";

export type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "logistika.theme";

function resolveSystem(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function apply(theme: Theme): void {
  if (typeof document === "undefined") return;
  const resolved = theme === "system" ? resolveSystem() : theme;
  document.documentElement.classList.toggle("dark", resolved === "dark");
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    try {
      const stored = (localStorage.getItem(STORAGE_KEY) as Theme | null) ?? "system";
      setTheme(stored);
      apply(stored);
    } catch {
      apply("system");
    }
  }, []);

  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => apply("system");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  function update(next: Theme): void {
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    apply(next);
  }

  function toggle(): void {
    const cur = theme === "system" ? resolveSystem() : theme;
    update(cur === "dark" ? "light" : "dark");
  }

  return { theme, setTheme: update, toggle };
}

/** Inline script — flash of wrong theme'ni oldini olish uchun. <html>'ga early apply qiladi. */
export const themeBootScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');var d=document.documentElement;var sys=matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(t==='system'&&sys)||(!t&&sys)){d.classList.add('dark');}}catch(e){}})();`;
