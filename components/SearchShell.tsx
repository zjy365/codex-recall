"use client";

import { useEffect, useState, useTransition } from "react";
import type { Diagnostics, SearchFilters, SearchResponse, SessionSearchResult } from "@/lib/shared/types";
import DiagnosticsStrip from "@/components/DiagnosticsStrip";
import FilterSidebar from "@/components/FilterSidebar";
import ResultList from "@/components/ResultList";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const initialFilters: SearchFilters = { query: "", cwd: "", timeBucket: "all", archived: "all" };
const SEARCH_DEBOUNCE_MS = 200;
const SEARCH_RESULT_LIMIT = 100;

export default function SearchShell() {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [results, setResults] = useState<SessionSearchResult[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (filters.query) params.set("q", filters.query);
    if (filters.cwd) params.set("cwd", filters.cwd);
    if (filters.timeBucket !== "all") params.set("time", filters.timeBucket);
    if (filters.archived !== "all") params.set("archived", filters.archived);
    params.set("limit", String(SEARCH_RESULT_LIMIT));

    const timeout = window.setTimeout(() => {
      startTransition(async () => {
        try {
          const response = await fetch(`/api/search?${params.toString()}`, { signal: controller.signal });
          const payload = (await response.json()) as SearchResponse;
          setResults(payload.results);
          setTotalResults(payload.totalResults);
          setDiagnostics(payload.diagnostics);
        } catch (error) {
          if ((error as Error).name !== "AbortError") throw error;
        }
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [filters]);

  async function refreshIndex() {
    await fetch("/api/index", { method: "POST" });
    setFilters((current) => ({ ...current }));
  }

  return (
    <div className="grid h-dvh min-w-0 grid-rows-[66px_auto_1fr] bg-background max-[980px]:h-auto max-[980px]:min-h-dvh max-[980px]:grid-rows-[auto_auto_auto]">
      <header className="grid grid-cols-[224px_minmax(280px,740px)_auto] items-center gap-3 border-b border-input-token bg-card px-3.5 py-2.5 shadow-[0_1px_0_rgb(255_255_255_/_0.8)_inset] max-[980px]:sticky max-[980px]:top-0 max-[980px]:z-10 max-[980px]:grid-cols-1 max-[980px]:grid-rows-[auto_auto_auto] max-[980px]:items-stretch max-[980px]:p-3">
        <div className="grid min-w-0">
          <strong className="truncate text-[20px] leading-tight font-bold">Codex Recall</strong>
        </div>
        <label
          className="grid h-10 min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-[9px] rounded-full border border-transparent bg-[color-mix(in_oklch,var(--color-muted-token)_86%,var(--color-foreground)_3%)] px-3.5 transition-[background,box-shadow] duration-[120ms] focus-within:bg-[color-mix(in_oklch,var(--color-card)_92%,var(--color-muted-token))] focus-within:shadow-[0_1px_2px_rgb(0_0_0_/_0.08)]"
        >
          <Search className="pointer-events-none text-[color-mix(in_oklch,var(--color-muted-foreground)_86%,var(--color-foreground))]" size={18} aria-hidden="true" />
          <Input
            className="h-full border-0 bg-transparent p-0 text-sm shadow-none focus:border-0 focus:shadow-none focus-visible:border-0 focus-visible:shadow-none"
            value={filters.query}
            onChange={(event) => setFilters({ ...filters, query: event.target.value })}
            aria-label="Search sessions"
            title="Search title, cwd, messages, file paths, commands"
            placeholder="Search sessions, cwd, commands, paths"
          />
        </label>
        <DiagnosticsStrip diagnostics={diagnostics} onRefresh={refreshIndex} refreshing={isPending} />
      </header>
      {diagnostics?.warnings.length ? (
        <div className="border-b border-[color-mix(in_oklch,var(--color-muted-foreground)_38%,var(--color-muted-token))] bg-muted-token px-4 py-2 text-[13px] text-muted-foreground">
          {diagnostics.warnings.length} source warnings. Results may be incomplete.
        </div>
      ) : null}
      <div className="grid h-full min-h-0 grid-cols-[272px_minmax(0,1fr)] max-[980px]:h-auto max-[980px]:grid-cols-1">
        <FilterSidebar filters={filters} results={results} totalResults={totalResults} onChange={setFilters} />
        <ResultList results={results} hasWarnings={Boolean(diagnostics?.warnings.length)} loading={isPending} />
      </div>
    </div>
  );
}
