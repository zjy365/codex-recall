import Link from "next/link";
import { notFound } from "next/navigation";
import SessionDetail from "@/components/SessionDetail";
import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { getSessionById, loadOrBuildIndex } from "@/lib/server/search-index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await loadOrBuildIndex(resolveCodexPaths());
  const session = getSessionById(payload, decodeURIComponent(id));

  if (!session) notFound();

  return (
    <main className="fixed inset-0 overflow-y-auto bg-background">
      <header className="flex items-center justify-between gap-3 border-b border-input-token bg-card px-3.5 py-2.5">
        <div className="grid min-w-0">
          <strong className="truncate text-[20px] leading-tight font-bold">Codex Recall</strong>
        </div>
        <Link
          className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-[7px] border border-border-token bg-card px-2.5 text-[13px] leading-none font-[620] text-foreground shadow-[0_1px_0_rgb(255_255_255_/_0.7)_inset] transition-[background,border-color,transform] duration-[120ms] hover:border-input-token hover:bg-muted-token focus-visible:outline-0 focus-visible:shadow-[0_0_0_2px_color-mix(in_oklch,var(--color-ring-token)_10%,transparent),2px_0_0_var(--color-primary)_inset] active:translate-y-px"
          href="/"
        >
          Back to search
        </Link>
      </header>
      <div className="mx-auto w-[min(980px,100%)]">
        <SessionDetail session={session} />
      </div>
    </main>
  );
}
