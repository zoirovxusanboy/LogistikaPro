import { ReactNode } from "react";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "brand",
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "brand" | "success" | "warning" | "danger";
}) {
  const toneBg = {
    brand: "bg-brand-100 text-brand-700",
    success: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    danger: "bg-rose-100 text-rose-700",
  }[tone];
  return (
    <div className="card p-5 flex items-center gap-4">
      {icon && (
        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${toneBg}`}>
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <div className="text-sm text-text-soft">{label}</div>
        <div className="text-2xl font-semibold leading-tight truncate">{value}</div>
        {hint && <div className="text-xs text-text-mute mt-0.5">{hint}</div>}
      </div>
    </div>
  );
}
