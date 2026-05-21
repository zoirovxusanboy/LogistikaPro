import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/api";

const statusVariant: Record<OrderStatus, string> = {
  draft: "badge-mute",
  pending_payment: "badge-warning",
  pending: "badge-warning",
  assigned: "badge-brand",
  picked_up: "badge-brand",
  in_progress: "badge-brand",
  delivered: "badge-success",
  completed: "badge-success",
  cancelled: "badge-danger",
  disputed: "badge-danger",
};

const statusLabel: Record<OrderStatus, string> = {
  draft: "Qoralama",
  pending_payment: "To'lov kutilmoqda",
  pending: "Yangi",
  assigned: "Biriktirildi",
  picked_up: "Yuk olindi",
  in_progress: "Yo'lda",
  delivered: "Yetkazildi",
  completed: "Yakunlandi",
  cancelled: "Bekor qilindi",
  disputed: "Bahsli",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={statusVariant[status]}>{statusLabel[status]}</span>;
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "brand" | "success" | "warning" | "danger" | "mute";
}

export function Badge({ variant = "mute", className, ...rest }: BadgeProps) {
  return <span className={cn(`badge-${variant}`, className)} {...rest} />;
}
