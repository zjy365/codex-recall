import { RefreshCw } from "lucide-react";
import type { Diagnostics } from "@/lib/shared/types";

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
  return (
    <div className="meta-row" aria-label="Diagnostics">
      <span>DB {counts.dbThreads}</span>
      <span>Index {counts.sessionIndexRecords}</span>
      <span>JSONL {counts.transcriptFiles}</span>
      <span>Archived {counts.archivedTranscriptFiles}</span>
      <span>Merged {counts.mergedSessions}</span>
      <button className="icon-button" onClick={onRefresh} disabled={refreshing} title="Refresh index" aria-label="Refresh index">
        <RefreshCw size={16} />
      </button>
    </div>
  );
}
