import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "secondary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "icon";

const variantClass: Record<ButtonVariant, string> = {
  default: "border-primary bg-primary text-primary-foreground hover:bg-[color-mix(in_oklch,var(--color-primary)_88%,white)]",
  secondary: "bg-secondary text-foreground hover:bg-muted-token",
  outline: "bg-card hover:bg-muted-token",
  ghost: "border-transparent bg-transparent shadow-none hover:bg-muted-token",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "min-h-[34px] px-2.5 text-[13px]",
  md: "min-h-[38px] px-3",
  icon: "h-[34px] min-h-[34px] w-9 p-0 max-[480px]:h-[30px] max-[480px]:min-h-[30px] max-[480px]:w-[34px]",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = "default", size = "md", ...props }, ref) => (
  <button
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center gap-1.5 rounded-[7px] border border-border-token text-foreground shadow-[0_1px_0_rgb(255_255_255_/_0.7)_inset] transition-[background,border-color,transform] duration-[120ms] active:translate-y-px disabled:opacity-55 focus-visible:outline-0 focus-visible:shadow-[0_0_0_2px_color-mix(in_oklch,var(--color-ring-token)_10%,transparent),2px_0_0_var(--color-primary)_inset] hover:border-input-token font-[620] leading-none",
      variantClass[variant],
      sizeClass[size],
      className,
    )}
    {...props}
  />
));

Button.displayName = "Button";
