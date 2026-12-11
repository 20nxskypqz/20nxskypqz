import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface VelaCardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export function VelaCard({ className, children, ...props }: VelaCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/75 dark:border-white/12",
        "bg-white/75 dark:bg-neutral-900/65 backdrop-blur-xl",
        "shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
