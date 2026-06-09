"use client";

import { ChevronDown, ChevronUp, Copy } from "lucide-react";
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
  const [copied, setCopied] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="bg-card max-[980px]:border-b max-[980px]:border-border-token" aria-label="Session detail">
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

  const renderedMessages = session.messages.filter((message) => message.text.trim().length > 0);

  return (
    <section className="bg-card max-[980px]:border-b max-[980px]:border-border-token" aria-label="Session detail">
      <div className="grid gap-[18px] p-5 max-[480px]:p-3">
        <div className="grid gap-2 border-b border-[color-mix(in_oklch,var(--color-border-token)_82%,white)] pb-4">
          <h1 className="m-0 text-[21px] leading-[1.22] font-[780] [overflow-wrap:anywhere]">{session.title}</h1>
          <div className="flex flex-wrap items-center gap-1.5 text-xs leading-[1.3] text-muted-foreground [&>span]:min-w-0 [&>span]:[overflow-wrap:anywhere] [&>span+span:before]:mr-1.5 [&>span+span:before]:text-[color-mix(in_oklch,var(--color-muted-foreground)_50%,var(--color-border-token))] [&>span+span:before]:content-['·']">
            <span>{formatShortDate(session.updatedAt)}</span>
            <span>{session.archived ? "Archived" : "Active"}</span>
            <span>{session.sourceNames.join(", ")}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 max-[480px]:grid max-[480px]:grid-cols-2">
          <Button variant="outline" size="sm" onClick={() => copy("Thread id", session.threadId)}>
            <Copy size={14} /> Thread id
          </Button>
          <Button variant="outline" size="sm" onClick={() => copy("Cwd", session.cwd)}>
            <Copy size={14} /> Cwd
          </Button>
          <Button variant="outline" size="sm" onClick={() => copy("JSONL", session.jsonlPath)}>
            <Copy size={14} /> JSONL
          </Button>
          <Button variant="outline" size="sm" onClick={() => copy("Title", session.title)}>
            <Copy size={14} /> Title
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
            <dd className="m-0 font-mono text-xs leading-[1.45] [overflow-wrap:anywhere]">{session.threadId}</dd>
          </div>
          <div className="grid min-w-0 gap-[3px] rounded-lg border border-border-token bg-[color-mix(in_oklch,var(--color-muted-token)_72%,white)] px-2.5 py-[9px]">
            <dt className="text-[11px] font-extrabold text-muted-foreground uppercase">Cwd</dt>
            <dd className="m-0 font-mono text-xs leading-[1.45] [overflow-wrap:anywhere]">{session.cwd}</dd>
          </div>
          <div className="grid min-w-0 gap-[3px] rounded-lg border border-border-token bg-[color-mix(in_oklch,var(--color-muted-token)_72%,white)] px-2.5 py-[9px]">
            <dt className="text-[11px] font-extrabold text-muted-foreground uppercase">JSONL</dt>
            <dd className="m-0 font-mono text-xs leading-[1.45] [overflow-wrap:anywhere]">{session.jsonlPath || "No transcript path"}</dd>
          </div>
        </dl>
        <section className="grid gap-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="mb-1 text-xs font-bold text-muted-foreground uppercase">Transcript</p>
              <p className="m-0 text-xs text-muted-foreground">{renderedMessages.length} messages rendered from the local JSONL transcript.</p>
            </div>
            {renderedMessages.length > 0 ? <ConversationDownload filename={`${session.threadId}.txt`} text={transcriptText(session)} /> : null}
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
