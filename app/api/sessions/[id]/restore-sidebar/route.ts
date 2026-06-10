import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { buildIndex, invalidateIndexCache } from "@/lib/server/search-index";
import { restoreSidebarVisibility, type RestoreSidebarMode } from "@/lib/server/restore-sidebar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { mode?: RestoreSidebarMode };
  const mode: RestoreSidebarMode = body.mode === "restore" ? "restore" : "dry-run";
  const paths = resolveCodexPaths();
  const result = await restoreSidebarVisibility(paths, decodeURIComponent(id), mode);

  if (mode === "restore" && result.ok) {
    invalidateIndexCache(paths);
    await buildIndex(paths);
  }

  const status = result.ok ? 200 : result.before ? 500 : 404;
  return Response.json(result, { status });
}
