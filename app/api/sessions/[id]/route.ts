import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { loadOrBuildIndex } from "@/lib/server/search-index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const payload = await loadOrBuildIndex(resolveCodexPaths());
  const session = payload.sessions.find((candidate) => candidate.threadId === decodeURIComponent(id)) || null;
  return Response.json({ session, diagnostics: payload.diagnostics });
}
