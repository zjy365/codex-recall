import { AlertTriangle, Database, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export default function EmptyState({ kind }: { kind: "no-data" | "no-results" | "warning" | "loading" }) {
  const state = {
    "no-data": {
      icon: Database,
      title: "No Codex sessions indexed",
      description: "Refresh the index after local sessions are available.",
    },
    "no-results": {
      icon: Search,
      title: "No matching sessions",
      description: "Try a topic, cwd, command, file path, or loosen the filters.",
    },
    warning: {
      icon: AlertTriangle,
      title: "Some sources did not load",
      description: "Results may be incomplete until local Codex data is readable.",
    },
    loading: {
      icon: Loader2,
      title: "Loading local sessions",
      description: "Indexing Codex threads, transcripts, and archived sessions.",
    },
  }[kind];
  const Icon = state.icon;

  return (
    <div className="grid min-h-[280px] place-items-center content-center gap-2 p-6 text-center text-sm text-muted-foreground" role={kind === "loading" ? "status" : undefined}>
      <div className={cn("grid size-[34px] place-items-center rounded-lg border border-border-token bg-card text-foreground", kind === "loading" && "animate-spin")}>
        <Icon size={18} />
      </div>
      <strong className="text-[15px] leading-tight text-foreground">{state.title}</strong>
      <span className="max-w-[34ch] leading-[1.45]">{state.description}</span>
    </div>
  );
}
