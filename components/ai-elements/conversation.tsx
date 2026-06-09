import type { HTMLAttributes, PropsWithChildren } from "react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

export function Conversation({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border border-border-token bg-card", className)} {...props} />;
}

export function ConversationContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("grid gap-3 p-3 max-[480px]:p-2.5", className)} {...props} />;
}

export function ConversationDownload({
  children,
  className,
  filename = "conversation.txt",
  text,
  ...props
}: PropsWithChildren<HTMLAttributes<HTMLButtonElement> & { filename?: string; text: string }>) {
  return (
    <button
      aria-label="Download conversation transcript"
      className={cn(
        "inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-[7px] border border-border-token bg-card px-2.5 text-[13px] leading-none font-[620] text-foreground shadow-[0_1px_0_rgb(255_255_255_/_0.7)_inset] transition-[background,border-color] hover:border-input-token hover:bg-muted-token",
        className,
      )}
      onClick={() => {
        const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      }}
      type="button"
      {...props}
    >
      {children || (
        <>
          <Download size={14} /> Download
        </>
      )}
    </button>
  );
}
