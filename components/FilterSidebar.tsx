import type { SearchFilters, SessionSearchResult } from "@/lib/shared/types";

export default function FilterSidebar({
  filters,
  results,
  onChange,
}: {
  filters: SearchFilters;
  results: SessionSearchResult[];
  onChange: (next: SearchFilters) => void;
}) {
  const cwds = [...new Set(results.map((result) => result.cwd).filter(Boolean))].sort();
  return (
    <aside className="sidebar">
      <p className="section-title">Project</p>
      <select className="search-input" value={filters.cwd} onChange={(event) => onChange({ ...filters, cwd: event.target.value })}>
        <option value="">All projects</option>
        {cwds.map((cwd) => (
          <option key={cwd} value={cwd}>
            {cwd}
          </option>
        ))}
      </select>

      <p className="section-title" style={{ marginTop: 18 }}>
        Time
      </p>
      <select
        className="search-input"
        value={filters.timeBucket}
        onChange={(event) => onChange({ ...filters, timeBucket: event.target.value as SearchFilters["timeBucket"] })}
      >
        <option value="all">All time</option>
        <option value="today">Today</option>
        <option value="this-week">This week</option>
        <option value="this-month">This month</option>
        <option value="older">Older</option>
      </select>

      <p className="section-title" style={{ marginTop: 18 }}>
        Status
      </p>
      <select
        className="search-input"
        value={filters.archived}
        onChange={(event) => onChange({ ...filters, archived: event.target.value as SearchFilters["archived"] })}
      >
        <option value="all">All sessions</option>
        <option value="active">Active</option>
        <option value="archived">Archived</option>
      </select>
    </aside>
  );
}
