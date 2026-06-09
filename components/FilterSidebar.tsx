import type { SearchFilters, SessionSearchResult } from "@/lib/shared/types";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function FilterSidebar({
  filters,
  results,
  totalResults,
  onChange,
}: {
  filters: SearchFilters;
  results: SessionSearchResult[];
  totalResults: number;
  onChange: (next: SearchFilters) => void;
}) {
  const cwds = [...new Set(results.map((result) => result.cwd).filter(Boolean))].sort();
  const active = results.filter((result) => !result.archived).length;
  const archived = results.length - active;
  return (
    <aside className="min-h-0 overflow-auto border-r border-input-token bg-sidebar-token p-4 max-[980px]:grid max-[980px]:grid-cols-3 max-[980px]:gap-2 max-[980px]:overflow-visible max-[980px]:border-r-0 max-[980px]:border-b max-[980px]:border-border-token max-[980px]:px-3 max-[980px]:py-2.5 max-[480px]:grid-cols-2 max-[480px]:p-3">
      <div className="mb-[22px] grid gap-[3px] border-b border-border-token pb-3.5 max-[980px]:hidden">
        <span className="mb-2 text-xs font-bold text-muted-foreground uppercase">Result Set</span>
        <strong className="text-[34px] leading-[0.95] font-[760] max-[480px]:text-[32px]">{totalResults}</strong>
        <span className="text-[13px] text-muted-foreground">{active} active, {archived} archived sessions</span>
        {totalResults > results.length ? <span className="text-[12px] text-muted-foreground">Showing first {results.length}</span> : null}
      </div>
      <div className="mt-0 grid gap-2 max-[480px]:col-span-full">
        <p className="mb-2 text-xs font-bold text-muted-foreground uppercase max-[980px]:hidden">Project</p>
        <Select value={filters.cwd || "__all__"} onValueChange={(value) => onChange({ ...filters, cwd: value === "__all__" ? "" : value })}>
          <SelectTrigger aria-label="Project filter">
            <SelectValue placeholder="All projects" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="__all__">All projects</SelectItem>
              {cwds.map((cwd) => (
                <SelectItem key={cwd} value={cwd}>
                  {cwd}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-[18px] grid gap-2 max-[980px]:mt-0">
        <p className="mb-2 text-xs font-bold text-muted-foreground uppercase max-[980px]:hidden">Time</p>
        <Select value={filters.timeBucket} onValueChange={(value) => onChange({ ...filters, timeBucket: value as SearchFilters["timeBucket"] })}>
          <SelectTrigger aria-label="Time filter">
            <SelectValue placeholder="All time" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All time</SelectItem>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="this-week">This week</SelectItem>
            <SelectItem value="this-month">This month</SelectItem>
            <SelectItem value="older">Older</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-[18px] grid gap-2 max-[980px]:mt-0">
        <p className="mb-2 text-xs font-bold text-muted-foreground uppercase max-[980px]:hidden">Status</p>
        <Select value={filters.archived} onValueChange={(value) => onChange({ ...filters, archived: value as SearchFilters["archived"] })}>
          <SelectTrigger aria-label="Status filter">
            <SelectValue placeholder="All sessions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sessions</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-6 rounded-lg border border-border-token bg-muted-token p-2.5 text-xs leading-[1.45] text-muted-foreground max-[980px]:hidden">
        Read-only local Codex session search. Cache lives outside <code className="font-mono text-[11px] text-foreground">~/.codex</code>.
      </div>
    </aside>
  );
}
