import type { SessionSearchResult } from "@/lib/shared/types";
import { formatShortDate } from "@/lib/shared/time";
import EmptyState from "@/components/EmptyState";

export default function ResultList({
  results,
  selectedId,
  onSelect,
  hasWarnings,
  loading,
}: {
  results: SessionSearchResult[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  hasWarnings: boolean;
  loading: boolean;
}) {
  if (loading && results.length === 0) return <EmptyState kind="loading" />;
  if (results.length === 0) return <EmptyState kind={hasWarnings ? "warning" : "no-results"} />;
  return (
    <main className="results" aria-label="Search results">
      {results.map((result) => (
        <button className="result-card" data-selected={result.threadId === selectedId} key={result.threadId} onClick={() => onSelect(result.threadId)}>
          <strong>{result.title}</strong>
          <span>{result.firstUserMessage || result.assistantPreview}</span>
          <span className="meta-row">
            <span>{formatShortDate(result.updatedAt)}</span>
            <span>{result.archived ? "Archived" : "Active"}</span>
            <span>{result.cwd}</span>
          </span>
          <span className="meta-row">
            {result.tags.map((tag) => (
              <span className="tag" key={tag}>
                {tag}
              </span>
            ))}
          </span>
          {result.matchedSnippets.map((snippet) => (
            <span key={snippet}>{snippet}</span>
          ))}
        </button>
      ))}
    </main>
  );
}
