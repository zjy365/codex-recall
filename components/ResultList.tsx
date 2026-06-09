import Link from "next/link";
import type { SessionSearchResult } from "@/lib/shared/types";
import { formatShortDate } from "@/lib/shared/time";
import EmptyState from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";

function shortenPath(path: string): string {
  const normalized = path.replace(/^\/Users\/[^/]+/, "~");
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length <= 4) return normalized;
  return `${parts[0] === "~" ? "~/" : ".../"}${parts.slice(-3).join("/")}`;
}

function resultPreview(result: SessionSearchResult): string {
  return result.firstUserMessage || result.assistantPreview || "No transcript preview available.";
}

export default function ResultList({
  results,
  hasWarnings,
  loading,
}: {
  results: SessionSearchResult[];
  hasWarnings: boolean;
  loading: boolean;
}) {
  if (loading && results.length === 0) return <EmptyState kind="loading" />;
  if (results.length === 0) return <EmptyState kind={hasWarnings ? "warning" : "no-results"} />;
  return (
    <main className="min-h-0 overflow-auto bg-background max-[980px]:overflow-visible max-[980px]:border-b max-[980px]:border-border-token" aria-label="Search results">
      {results.map((result, resultIndex) => (
        <Link
          href={`/sessions/${encodeURIComponent(result.threadId)}`}
          className="grid w-full gap-[7px] border-b border-[color-mix(in_oklch,var(--color-border-token)_82%,white)] bg-transparent px-[15px] py-3.5 text-left text-inherit transition-[background,box-shadow] duration-[120ms] [overflow-wrap:anywhere] hover:bg-[color-mix(in_oklch,var(--color-muted-token)_72%,white)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color-mix(in_oklch,var(--color-ring-token)_35%,transparent)] active:bg-[color-mix(in_oklch,var(--color-secondary)_82%,white)] max-[480px]:px-3.5 max-[480px]:py-3"
          key={`${result.threadId}:${resultIndex}`}
        >
          <span className="block text-sm leading-[1.35] font-[740] [overflow-wrap:anywhere]">{result.title}</span>
          <span className="line-clamp-2 overflow-hidden text-[13px] leading-[1.45] text-[color-mix(in_oklch,var(--color-foreground)_80%,var(--color-muted-foreground))]">{resultPreview(result)}</span>
          <span className="flex flex-wrap items-center gap-1.5 text-xs leading-[1.3] text-muted-foreground [&>span]:min-w-0 [&>span]:[overflow-wrap:anywhere] [&>span+span:before]:mr-1.5 [&>span+span:before]:text-[color-mix(in_oklch,var(--color-muted-foreground)_50%,var(--color-border-token))] [&>span+span:before]:content-['·']">
            <span>{formatShortDate(result.updatedAt)}</span>
            <span>{result.archived ? "Archived" : "Active"}</span>
            <span title={result.cwd}>{shortenPath(result.cwd)}</span>
          </span>
          <span className="flex min-w-0 flex-wrap gap-[5px]">
            {result.tags.slice(0, 5).map((tag, tagIndex) => (
              <Badge variant="secondary" key={`${result.threadId}:tag:${tag}:${tagIndex}`}>
                {tag}
              </Badge>
            ))}
            {result.tags.length > 5 ? <Badge variant="outline">+{result.tags.length - 5}</Badge> : null}
          </span>
          {result.matchedSnippets.slice(0, 2).map((snippet, snippetIndex) => (
            <span
              className="line-clamp-2 overflow-hidden rounded-[7px] border border-[color-mix(in_oklch,var(--color-border-token)_70%,white)] bg-muted-token px-2 py-[7px] text-xs leading-[1.45] text-[color-mix(in_oklch,var(--color-foreground)_74%,var(--color-muted-foreground))] [overflow-wrap:anywhere]"
              key={`${result.threadId}:snippet:${snippetIndex}:${snippet.slice(0, 24)}`}
            >
              {snippet}
            </span>
          ))}
        </Link>
      ))}
    </main>
  );
}
