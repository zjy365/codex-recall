import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { buildIndex } from "@/lib/server/search-index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const payload = await buildIndex(resolveCodexPaths());
  return Response.json(payload);
}
