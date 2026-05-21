import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-5 w-5 rounded-full border-2 border-current border-t-transparent animate-spin",
        className
      )}
      role="status"
      aria-label="loading"
    />
  );
}

export function FullPageSpinner() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-brand-600">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function EmptyState({
  title,
  body,
  icon,
  action,
}: {
  title: string;
  body?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="card p-10 text-center flex flex-col items-center gap-3">
      {icon && <div className="text-text-mute">{icon}</div>}
      <div className="text-base font-semibold">{title}</div>
      {body && <div className="text-sm text-text-soft max-w-md">{body}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
