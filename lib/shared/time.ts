import type { TimeBucket } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function toIso(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function getTimeBucket(iso: string | null, now = new Date()): TimeBucket {
  if (!iso) return "older";
  const value = new Date(iso).getTime();
  if (Number.isNaN(value)) return "older";
  const diff = now.getTime() - value;
  if (diff < DAY_MS) return "today";
  if (diff < DAY_MS * 7) return "this-week";
  if (diff < DAY_MS * 31) return "this-month";
  return "older";
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return "Unknown";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleString("zh-CN", {
    hour12: false,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
