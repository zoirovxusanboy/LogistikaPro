"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/store/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark =
    mounted &&
    (theme === "dark" ||
      (theme === "system" &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches));

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? "Yorug' rejim" : "Qorong'i rejim"}
      title={isDark ? "Yorug' rejim" : "Qorong'i rejim"}
      className={cn(
        "relative h-9 w-9 rounded-xl border border-border bg-surface hover:bg-surface-2 transition-colors flex items-center justify-center text-text-soft hover:text-text overflow-hidden",
        className
      )}
    >
      <Sun
        className={cn(
          "h-4.5 w-4.5 absolute transition-all duration-300",
          isDark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
        )}
      />
      <Moon
        className={cn(
          "h-4.5 w-4.5 absolute transition-all duration-300",
          isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
        )}
      />
    </button>
  );
}
