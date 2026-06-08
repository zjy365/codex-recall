import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { loadOrBuildIndex } from "@/lib/server/search-index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await loadOrBuildIndex(resolveCodexPaths());
  return Response.json(payload.diagnostics);
}
