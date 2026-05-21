import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"],
      },
      colors: {
        bg: "hsl(var(--bg))",
        surface: "hsl(var(--surface))",
        "surface-2": "hsl(var(--surface-2))",
        border: "hsl(var(--border))",
        ring: "hsl(var(--ring))",
        text: "hsl(var(--text))",
        "text-soft": "hsl(var(--text-soft))",
        "text-mute": "hsl(var(--text-mute))",
        brand: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
        },
        accent: {
          400: "#22d3ee",
          500: "#06b6d4",
          600: "#0891b2",
        },
        success: { 500: "#16a34a", 600: "#15803d" },
        warning: { 500: "#f59e0b", 600: "#d97706" },
        danger: { 500: "#ef4444", 600: "#dc2626" },
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,23,42,0.04), 0 4px 12px rgba(15,23,42,0.06)",
        elevated: "0 4px 24px rgba(15,23,42,0.08)",
        focus: "0 0 0 3px hsl(var(--ring) / 0.35)",
      },
      borderRadius: {
        xl2: "1rem",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        slideUp: {
          "0%": { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        pulseSoft: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
        toastIn: {
          "0%": { transform: "translateX(120%) scale(0.95)", opacity: "0" },
          "60%": { transform: "translateX(-4%) scale(1.01)", opacity: "1" },
          "100%": { transform: "translateX(0) scale(1)", opacity: "1" },
        },
        toastOut: {
          "0%": { transform: "translateX(0) scale(1)", opacity: "1" },
          "100%": { transform: "translateX(120%) scale(0.95)", opacity: "0" },
        },
        modalIn: {
          "0%": { transform: "translateY(12px) scale(0.96)", opacity: "0" },
          "100%": { transform: "translateY(0) scale(1)", opacity: "1" },
        },
        gradientShift: {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        livePulse: {
          "0%": { transform: "scale(1)", opacity: "1" },
          "100%": { transform: "scale(2.4)", opacity: "0" },
        },
        bounceIn: {
          "0%": { transform: "translateY(16px) scale(0.92)", opacity: "0" },
          "70%": { transform: "translateY(-2px) scale(1.02)", opacity: "1" },
          "100%": { transform: "translateY(0) scale(1)", opacity: "1" },
        },
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 200ms ease-out",
        slideUp: "slideUp 240ms ease-out",
        pulseSoft: "pulseSoft 1.4s ease-in-out infinite",
        toastIn: "toastIn 320ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        toastOut: "toastOut 200ms ease-in forwards",
        modalIn: "modalIn 220ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        gradientShift: "gradientShift 8s ease infinite",
        livePulse: "livePulse 1.6s cubic-bezier(0, 0, 0.2, 1) infinite",
        bounceIn: "bounceIn 380ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        floaty: "floaty 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
