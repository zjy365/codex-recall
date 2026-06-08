export default function EmptyState({ kind }: { kind: "no-data" | "no-results" | "warning" | "loading" }) {
  const copy = {
    "no-data": "No local Codex sessions were indexed.",
    "no-results": "No sessions match the current query and filters.",
    warning: "Some local data sources failed to load. Results may be incomplete.",
    loading: "Loading local Codex sessions...",
  }[kind];
  return <div className="empty">{copy}</div>;
}
