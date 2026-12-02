import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary/12 text-primary",
  success:
    "bg-[hsl(152_55%_34%/0.14)] text-[hsl(152_55%_26%)] dark:text-[hsl(152_50%_62%)]",
  warning:
    "bg-[hsl(34_92%_52%/0.18)] text-[hsl(30_80%_30%)] dark:text-[hsl(34_92%_64%)]",
  danger: "bg-destructive/12 text-destructive",
  info: "bg-[hsl(205_70%_42%/0.14)] text-[hsl(205_70%_32%)] dark:text-[hsl(205_70%_68%)]",
  accent:
    "bg-accent/22 text-[hsl(30_70%_26%)] dark:text-[hsl(34_92%_68%)]",
} as const;

export type BadgeTone = keyof typeof tones;

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
