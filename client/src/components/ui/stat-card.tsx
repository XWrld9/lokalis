import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  primary: "bg-primary/10 text-primary",
  accent: "bg-accent/22 text-[hsl(30_70%_28%)] dark:text-[hsl(34_92%_66%)]",
  success:
    "bg-[hsl(152_55%_34%/0.14)] text-[hsl(152_55%_26%)] dark:text-[hsl(152_50%_62%)]",
  danger: "bg-destructive/12 text-destructive",
  info: "bg-[hsl(205_70%_42%/0.14)] text-[hsl(205_70%_32%)] dark:text-[hsl(205_70%_68%)]",
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "primary",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5 shadow-soft", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", tones[tone])}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
