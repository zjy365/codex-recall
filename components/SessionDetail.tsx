"use client";

import { ChevronDown, ChevronUp, Copy, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionDocument } from "@/lib/shared/types";
import { formatShortDate } from "@/lib/shared/time";
import EmptyState from "@/components/EmptyState";
import { Conversation, ConversationContent, ConversationDownload } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const LONG_MESSAGE_CHARS = 1800;
const COLLAPSED_MESSAGE_CHARS = 1200;

type RestoreThreadState = {
  archived: boolean;
  updatedAt: number | null;
  updatedAtMs: number | null;
};

type RestoreResult = {
  ok: boolean;
  mode: "dry-run" | "restore";
  changed: boolean;
  backupDir: string | null;
  before: RestoreThreadState | null;
  after: RestoreThreadState | null;
  actions: string[];
  warnings: string[];
};

function roleLabel(role: SessionDocument["messages"][number]["role"]): string {
  return {
    assistant: "assistant",
    developer: "developer",
    system: "system",
    tool: "tool",
    user: "user",
  }[role];
}

function transcriptText(session: SessionDocument): string {
  return session.messages
    .map((message, index) => {
      const timestamp = message.timestamp ? ` ${formatShortDate(message.timestamp)}` : "";
      return `#${index + 1} ${roleLabel(message.role)}${timestamp}\n${message.text}`;
    })
    .join("\n\n");
}

function MessageStack({ messages }: { messages: SessionDocument["messages"] }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="grid gap-2.5">
      {messages.map((message, index) => {
        const key = `${message.role}:${message.timestamp || index}:${index}`;
        const isLong = message.text.length > LONG_MESSAGE_CHARS;
        const isExpanded = expanded[key] || !isLong;
        const displayedText = isExpanded ? message.text : `${message.text.slice(0, COLLAPSED_MESSAGE_CHARS).trimEnd()}\n\n...`;

        return (
          <Message from={message.role} key={key}>
            <MessageContent className={message.role === "user" ? "max-w-[min(100%,68ch)]" : undefined}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex w-fit rounded-[5px] border border-[color-mix(in_oklch,var(--color-border-token)_76%,white)] bg-card px-[5px] py-0.5 text-[11px] leading-none font-bold text-muted-foreground uppercase">
                  {roleLabel(message.role)}
                </span>
                {message.timestamp ? <span className="text-[11px] leading-none text-muted-foreground">{formatShortDate(message.timestamp)}</span> : null}
                {isLong ? <span className="text-[11px] leading-none text-muted-foreground">{message.text.length.toLocaleString("en-US")} chars</span> : null}
              </div>
              <MessageResponse
                className={
                  message.role === "user"
                    ? "bg-muted-token"
                    : message.role === "developer" || message.role === "system" || message.role === "tool"
                      ? "bg-[color-mix(in_oklch,var(--color-muted-token)_70%,white)] font-mono text-xs"
                      : undefined
                }
              >
                {displayedText}
              </MessageResponse>
              {isLong ? (
                <Button
                  className="w-fit"
                  onClick={() => setExpanded((current) => ({ ...current, [key]: !isExpanded }))}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  {isExpanded ? "Collapse" : "Expand"}
                </Button>
              ) : null}
            </MessageContent>
          </Message>
        );
      })}
    </div>
  );
}

export default function SessionDetail({ session }: { session: SessionDocument | null }) {
  const router = useRouter();
  const [copied, setCopied] = useState<string | null>(null);
  const [restorePreview, setRestorePreview] = useState<RestoreResult | null>(null);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [restoreBusy, setRestoreBusy] = useState<"dry-run" | "restore" | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="bg-card max-[980px]:border-b max-[980px]:border-border-token" aria-label="Session detail">
        <EmptyState kind="no-results" />
      </div>
    );
  }
  const currentSession = session;

  async function copy(label: string, value: string | null) {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(label);
    window.setTimeout(() => setCopied(null), 1200);
  }

  async function requestRestore(mode: "dry-run" | "restore") {
    setRestoreBusy(mode);
    setRestoreError(null);
    try {
      const response = await fetch(`/api/sessions/${encodeURIComponent(currentSession.threadId)}/restore-sidebar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const payload = (await response.json()) as RestoreResult;
      if (!response.ok || !payload.ok) {
        throw new Error(payload.warnings?.[0] || "Restore request failed.");
      }
      if (mode === "dry-run") {
        setRestorePreview(payload);
      } else {
        setRestoreResult(payload);
        setRestorePreview(null);
        router.refresh();
      }
    } catch (error) {
      setRestoreError(error instanceof Error ? error.message : "Restore request failed.");
    } finally {
      setRestoreBusy(null);
    }
  }

  const renderedMessages = currentSession.messages.filter((message) => message.text.trim().length > 0);
  const resumeCommand = `cd ${fishQuote(currentSession.cwd)}\ncodex resume ${currentSession.threadId}`;
  const unarchiveResumeCommand = `cd ${fishQuote(currentSession.cwd)}\ncodex unarchive ${currentSession.threadId}\ncodex resume ${currentSession.threadId}`;

  return (
    <section className="bg-card max-[980px]:border-b max-[980px]:border-border-token" aria-label="Session detail">
      <div className="grid gap-[18px] p-5 max-[480px]:p-3">
        <div className="grid gap-2 border-b border-[color-mix(in_oklch,var(--color-border-token)_82%,white)] pb-4">
          <h1 className="m-0 text-[21px] leading-[1.22] font-[780] [overflow-wrap:anywhere]">{currentSession.title}</h1>
          <div className="flex flex-wrap items-center gap-1.5 text-xs leading-[1.3] text-muted-foreground [&>span]:min-w-0 [&>span]:[overflow-wrap:anywhere] [&>span+span:before]:mr-1.5 [&>span+span:before]:text-[color-mix(in_oklch,var(--color-muted-foreground)_50%,var(--color-border-token))] [&>span+span:before]:content-['·']">
            <span>{formatShortDate(currentSession.updatedAt)}</span>
            <span>{currentSession.archived ? "Archived" : "Active"}</span>
            <span>{currentSession.sourceNames.join(", ")}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 max-[480px]:grid max-[480px]:grid-cols-2">
          <Button variant="outline" size="sm" onClick={() => copy("Resume command", currentSession.archived ? unarchiveResumeCommand : resumeCommand)}>
            <Copy size={14} /> Resume command
          </Button>
          {copied ? (
            <Badge className="min-h-[34px] self-center max-[480px]:col-span-full max-[480px]:justify-self-start" variant="outline" role="status">
              {copied} copied
            </Badge>
          ) : null}
        </div>
        <dl className="m-0 grid gap-2">
          <div className="grid min-w-0 gap-[3px] rounded-lg border border-border-token bg-[color-mix(in_oklch,var(--color-muted-token)_72%,white)] px-2.5 py-[9px]">
            <dt className="text-[11px] font-extrabold text-muted-foreground uppercase">Thread</dt>
            <dd className="m-0 font-mono text-xs leading-[1.45] [overflow-wrap:anywhere]">{currentSession.threadId}</dd>
          </div>
          <div className="grid min-w-0 gap-[3px] rounded-lg border border-border-token bg-[color-mix(in_oklch,var(--color-muted-token)_72%,white)] px-2.5 py-[9px]">
            <dt className="text-[11px] font-extrabold text-muted-foreground uppercase">Cwd</dt>
            <dd className="m-0 font-mono text-xs leading-[1.45] [overflow-wrap:anywhere]">{currentSession.cwd}</dd>
          </div>
          <div className="grid min-w-0 gap-[3px] rounded-lg border border-border-token bg-[color-mix(in_oklch,var(--color-muted-token)_72%,white)] px-2.5 py-[9px]">
            <dt className="text-[11px] font-extrabold text-muted-foreground uppercase">JSONL</dt>
            <dd className="m-0 font-mono text-xs leading-[1.45] [overflow-wrap:anywhere]">{currentSession.jsonlPath || "No transcript path"}</dd>
          </div>
        </dl>
        <section className="grid gap-3 rounded-lg border border-[color-mix(in_oklch,var(--color-border-token)_78%,white)] bg-[color-mix(in_oklch,var(--color-muted-token)_72%,white)] p-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="m-0 text-xs font-bold text-muted-foreground uppercase">Restore visibility</p>
                <Badge variant="outline">Experimental</Badge>
              </div>
              <p className="m-0 max-w-[72ch] text-[13px] leading-[1.45] text-muted-foreground">
                Preview does not write files. Restore creates a fresh timestamped backup, marks this thread active, and moves it to the recent index so Codex App is more likely to show it after refresh or restart.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={restoreBusy !== null} onClick={() => requestRestore("dry-run")} size="sm" type="button" variant="outline">
                {restoreBusy === "dry-run" ? "Checking" : "Preview"}
              </Button>
              <Button disabled={restoreBusy !== null} onClick={() => requestRestore("restore")} size="sm" type="button">
                <RotateCcw size={14} />
                {restoreBusy === "restore" ? "Restoring" : "Restore to sidebar"}
              </Button>
            </div>
          </div>
          {restorePreview ? (
            <div className="grid gap-1 rounded-[7px] border border-border-token bg-card px-2.5 py-2 text-xs leading-[1.45] text-muted-foreground">
              <strong className="text-foreground">Preview</strong>
              <span>Before: {restorePreview.before?.archived ? "Archived" : "Active"}</span>
              <span>After: {restorePreview.after?.archived ? "Archived" : "Active"} and refreshed as recent</span>
              <span>Actions: {restorePreview.actions.join(", ")}</span>
            </div>
          ) : null}
          {restoreResult ? (
            <div className="grid gap-1 rounded-[7px] border border-border-token bg-card px-2.5 py-2 text-xs leading-[1.45] text-muted-foreground" role="status">
              <strong className="text-foreground">Restored</strong>
              <span>Backup: {restoreResult.backupDir || "No backup path returned"}</span>
              <span>Restart Codex App to refresh the sidebar and continue this session there.</span>
            </div>
          ) : null}
          {restoreError ? (
            <div className="rounded-[7px] border border-[color-mix(in_oklch,var(--color-destructive)_35%,var(--color-border-token))] bg-card px-2.5 py-2 text-xs leading-[1.45] text-destructive" role="alert">
              {restoreError}
            </div>
          ) : null}
          {restorePreview?.warnings.length || restoreResult?.warnings.length ? (
            <div className="rounded-[7px] border border-border-token bg-card px-2.5 py-2 text-xs leading-[1.45] text-muted-foreground">
              {(restorePreview?.warnings || restoreResult?.warnings || []).join(" ")}
            </div>
          ) : null}
        </section>
        <section className="grid gap-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="mb-1 text-xs font-bold text-muted-foreground uppercase">Transcript</p>
              <p className="m-0 text-xs text-muted-foreground">{renderedMessages.length} messages rendered from the local JSONL transcript.</p>
            </div>
            {renderedMessages.length > 0 ? <ConversationDownload filename={`${currentSession.threadId}.txt`} text={transcriptText(currentSession)} /> : null}
          </div>
          {renderedMessages.length > 0 ? (
            <Conversation data-conversation>
              <ConversationContent data-conversation-content>
                <MessageStack messages={renderedMessages} />
              </ConversationContent>
            </Conversation>
          ) : (
            <div className="rounded-lg border border-border-token bg-muted-token p-4 text-sm text-muted-foreground">No transcript messages were found for this session.</div>
          )}
        </section>
      </div>
    </section>
  );
}

function fishQuote(value: string): string {
  return `'${value.replaceAll("\\", "\\\\").replaceAll("'", "\\'")}'`;
}
