import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { countSearchMatches, loadOrBuildIndex, searchSessions } from "@/lib/server/search-index";
import type { SearchFilters } from "@/lib/shared/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const filters: SearchFilters = {
    query: url.searchParams.get("q") || "",
    cwd: url.searchParams.get("cwd") || "",
    timeBucket: parseTimeBucket(url.searchParams.get("time")),
    archived: parseArchived(url.searchParams.get("archived")),
  };
  const limit = parseLimit(url.searchParams.get("limit"));
  const payload = await loadOrBuildIndex(resolveCodexPaths());
  return Response.json({
    results: searchSessions(payload, filters, { limit }),
    totalResults: countSearchMatches(payload, filters),
    limit,
    diagnostics: payload.diagnostics,
  });
}

function parseTimeBucket(value: string | null): SearchFilters["timeBucket"] {
  if (value === "today" || value === "this-week" || value === "this-month" || value === "older") return value;
  return "all";
}

function parseArchived(value: string | null): SearchFilters["archived"] {
  if (value === "active" || value === "archived") return value;
  return "all";
}

function parseLimit(value: string | null): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 100;
  return Math.min(500, Math.max(1, Math.floor(parsed)));
}
