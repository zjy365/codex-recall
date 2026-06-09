import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-[42px] w-full min-w-0 rounded-lg border border-input-token bg-card px-3 text-foreground outline-0 focus:border-primary focus:shadow-[0_0_0_2px_color-mix(in_oklch,var(--color-ring-token)_10%,transparent)]",
      className,
    )}
    {...props}
  />
));

Input.displayName = "Input";
