import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "secondary" | "outline";

const variantClass: Record<BadgeVariant, string> = {
  default: "border-primary bg-primary text-primary-foreground",
  secondary: "border-border-token bg-accent-token text-accent-foreground",
  outline: "bg-transparent",
};

export function Badge({ className, variant = "default", ...props }: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-md border border-border-token bg-card px-1.5 py-0.5 text-xs leading-[1.35] text-muted-foreground",
        variantClass[variant],
        className,
      )}
      {...props}
    />
  );
}
