import { Copy } from "lucide-react";
import { useState } from "react";
import type { SessionDocument } from "@/lib/shared/types";
import { formatShortDate } from "@/lib/shared/time";
import EmptyState from "@/components/EmptyState";

export default function SessionDetail({ session }: { session: SessionDocument | null }) {
  const [copied, setCopied] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="detail" aria-label="Session detail">
        <EmptyState kind="no-results" />
      </div>
    );
  }

  async function copy(label: string, value: string | null) {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(label);
    window.setTimeout(() => setCopied(null), 1200);
  }

  return (
    <section className="detail" aria-label="Session detail">
      <div className="detail-inner">
        <div>
          <h1>{session.title}</h1>
          <div className="meta-row">
            <span>{formatShortDate(session.updatedAt)}</span>
            <span>{session.archived ? "Archived" : "Active"}</span>
            <span>{session.sourceNames.join(", ")}</span>
          </div>
        </div>
        <div className="copy-row">
          <button className="text-button" onClick={() => copy("Thread id", session.threadId)}>
            <Copy size={14} /> Thread id
          </button>
          <button className="text-button" onClick={() => copy("Cwd", session.cwd)}>
            <Copy size={14} /> Cwd
          </button>
          <button className="text-button" onClick={() => copy("JSONL", session.jsonlPath)}>
            <Copy size={14} /> JSONL
          </button>
          <button className="text-button" onClick={() => copy("Title", session.title)}>
            <Copy size={14} /> Title
          </button>
          {copied ? <span className="tag">{copied} copied</span> : null}
        </div>
        <pre>{JSON.stringify({ threadId: session.threadId, cwd: session.cwd, jsonlPath: session.jsonlPath, createdAt: session.createdAt, updatedAt: session.updatedAt }, null, 2)}</pre>
        <section>
          <p className="section-title">Opening messages</p>
          <pre>{session.messages.slice(0, 4).map((message) => `${message.role}: ${message.text}`).join("\n\n")}</pre>
        </section>
        <section>
          <p className="section-title">Latest messages</p>
          <pre>{session.messages.slice(-4).map((message) => `${message.role}: ${message.text}`).join("\n\n")}</pre>
        </section>
      </div>
    </section>
  );
}
