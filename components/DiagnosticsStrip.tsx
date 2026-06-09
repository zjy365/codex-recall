import { RefreshCw } from "lucide-react";
import type { Diagnostics } from "@/lib/shared/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function formatIndexedAt(value: string | null): string {
  if (!value) return "Index has not run";
  return `Last indexed ${new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export default function DiagnosticsStrip({
  diagnostics,
  onRefresh,
  refreshing,
}: {
  diagnostics: Diagnostics | null;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  if (!diagnostics) return null;
  const counts = diagnostics.counts;
  const metricClass =
    "inline-flex min-h-8 flex-none items-baseline gap-[5px] whitespace-nowrap rounded-[7px] border border-border-token bg-card px-2 py-[5px] text-xs text-muted-foreground max-[480px]:min-h-7 max-[480px]:px-[9px] max-[480px]:py-1";
  return (
    <div className="flex max-w-full min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-[480px]:mr-0 max-[480px]:pr-0" aria-label="Diagnostics">
      <span className={metricClass}>
        <strong className="text-[13px] text-foreground">{counts.mergedSessions}</strong> <span className="max-[480px]:hidden">merged</span>
      </span>
      <span className={metricClass}>
        <strong className="text-[13px] text-foreground">{counts.dbThreads}</strong> <span className="max-[480px]:hidden">db</span>
      </span>
      <span className={metricClass}>
        <strong className="text-[13px] text-foreground">{counts.transcriptFiles}</strong> <span className="max-[480px]:hidden">jsonl</span>
      </span>
      <span className={metricClass}>
        <strong className="text-[13px] text-foreground">{counts.archivedTranscriptFiles}</strong> <span className="max-[480px]:hidden">archived</span>
      </span>
      <Button variant="outline" size="icon" onClick={onRefresh} disabled={refreshing} title={formatIndexedAt(diagnostics.indexedAt)} aria-label="Refresh index">
        <RefreshCw className={cn(refreshing && "animate-spin")} size={16} />
      </Button>
    </div>
  );
}
