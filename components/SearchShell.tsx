"use client";

import { useEffect, useState, useTransition } from "react";
import type { Diagnostics, SearchFilters, SearchResponse, SessionDetailResponse, SessionDocument, SessionSearchResult } from "@/lib/shared/types";
import DiagnosticsStrip from "@/components/DiagnosticsStrip";
import FilterSidebar from "@/components/FilterSidebar";
import ResultList from "@/components/ResultList";
import SessionDetail from "@/components/SessionDetail";

const initialFilters: SearchFilters = { query: "", cwd: "", timeBucket: "all", archived: "all" };

export default function SearchShell() {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [results, setResults] = useState<SessionSearchResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<SessionDocument | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.query) params.set("q", filters.query);
    if (filters.cwd) params.set("cwd", filters.cwd);
    if (filters.timeBucket !== "all") params.set("time", filters.timeBucket);
    if (filters.archived !== "all") params.set("archived", filters.archived);
    startTransition(async () => {
      const response = await fetch(`/api/search?${params.toString()}`);
      const payload = (await response.json()) as SearchResponse;
      setResults(payload.results);
      setDiagnostics(payload.diagnostics);
      setSelectedId((current) => {
        if (current && payload.results.some((result) => result.threadId === current)) return current;
        return payload.results[0]?.threadId || null;
      });
      if (payload.results.length === 0) setSelectedSession(null);
    });
  }, [filters]);

  useEffect(() => {
    if (!selectedId) return;
    startTransition(async () => {
      const response = await fetch(`/api/sessions/${encodeURIComponent(selectedId)}`);
      const payload = (await response.json()) as SessionDetailResponse;
      setSelectedSession(payload.session);
      setDiagnostics(payload.diagnostics);
    });
  }, [selectedId]);

  async function refreshIndex() {
    await fetch("/api/index", { method: "POST" });
    setFilters((current) => ({ ...current }));
  }

  return (
    <div className="app-frame">
      <header className="topbar">
        <input
          className="search-input"
          value={filters.query}
          onChange={(event) => setFilters({ ...filters, query: event.target.value })}
          aria-label="Search sessions"
          title="Search title, cwd, messages, file paths, commands"
        />
        <DiagnosticsStrip diagnostics={diagnostics} onRefresh={refreshIndex} refreshing={isPending} />
      </header>
      {diagnostics?.warnings.length ? <div className="warning">{diagnostics.warnings.length} source warnings. Results may be incomplete.</div> : null}
      <div className="main-grid">
        <FilterSidebar filters={filters} results={results} onChange={setFilters} />
        <ResultList results={results} selectedId={selectedId} onSelect={setSelectedId} hasWarnings={Boolean(diagnostics?.warnings.length)} loading={isPending} />
        <SessionDetail session={selectedSession} />
      </div>
    </div>
  );
}
