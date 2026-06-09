import type { HTMLAttributes, PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

type MessageRole = "user" | "assistant" | "system" | "developer" | "tool";

export function Message({ className, from, ...props }: HTMLAttributes<HTMLDivElement> & { from: MessageRole }) {
  return <div className={cn("flex w-full", from === "user" ? "justify-end" : "justify-start", className)} data-role={from} {...props} />;
}

export function MessageContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("grid max-w-[min(100%,74ch)] gap-[5px]", className)} {...props} />;
}

export function MessageResponse({ children, className, ...props }: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border-token bg-card px-3 py-2.5 text-[13px] leading-[1.55] whitespace-pre-wrap text-[color-mix(in_oklch,var(--color-foreground)_82%,black)] [overflow-wrap:anywhere]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
