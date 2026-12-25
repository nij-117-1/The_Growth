/** Pure rules for "Get known": stored data, the ladder and the Markdown profile. */
import {
  ENTRY_TYPES,
  EntrySchema,
  ProfileSchema,
  TYPE_LABELS,
  type Entry,
  type KnownDoc,
} from "../types";
import type { Idea } from "./ladders";

/** Drops records that do not parse, so one bad record cannot break the page. */
export function normalizeKnownDoc(stored: unknown): KnownDoc {
  const raw = (stored ?? {}) as { entries?: unknown; profiles?: unknown };
  const keep = <T>(list: unknown, schema: { safeParse(value: unknown): { success: boolean; data?: T } }): T[] =>
    (Array.isArray(list) ? list : []).flatMap((item) => {
      const parsed = schema.safeParse(item);
      return parsed.success ? [parsed.data as T] : [];
    });
  return { entries: keep(raw.entries, EntrySchema), profiles: keep(raw.profiles, ProfileSchema) };
}

/** Newest first. */
export function sortEntries(entries: readonly Entry[]): Entry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

/** The smallest idea not yet done, or null when all are done. */
export function nextIdea(ladder: readonly Idea[], entries: readonly Entry[]): Idea | null {
  const done = new Set(entries.map((entry) => entry.ideaId));
  return ladder.find((idea) => !done.has(idea.id)) ?? null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "5 Jan 2026". Same text on server and browser. */
export function formatDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}

/** One line of plain text: typed Markdown or HTML cannot change the layout or add links and images. */
export function escapeLine(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_[\]<>#|~&!]/g, "\\$&")
    .replace(/^([-+=])/, "\\$1")
    .replace(/^(\d+)([.)])/, "$1\\$2");
}

const escapeBlock = (text: string) => text.split(/\r?\n/).map(escapeLine).join("\n").trim();

export interface ProfileInput {
  name: string;
  about: string;
  field: string;
  entries: readonly Entry[];
}

export function toProfileMarkdown({ name, about, field, entries }: ProfileInput): string {
  const parts = [`# ${escapeLine(name) || "My profile"}`];
  if (field.trim()) parts.push(escapeLine(field));
  if (about.trim()) parts.push("## About me", escapeBlock(about));
  const sorted = sortEntries(entries);
  for (const type of ENTRY_TYPES) {
    const group = sorted.filter((entry) => entry.type === type);
    if (!group.length) continue;
    parts.push(`## ${TYPE_LABELS[type]}`);
    parts.push(
      group
        .map((entry) => {
          let line = `- **${escapeLine(entry.title)}** (${formatDay(entry.date)})`;
          if (entry.note) line += `: ${escapeLine(entry.note)}`;
          if (entry.link) line += ` <${entry.link}>`;
          return line;
        })
        .join("\n"),
    );
  }
  return `${parts.join("\n\n")}\n`;
}

/** What the AI sees: no name and no links. */
export function entriesForAi(entries: readonly Entry[]): string {
  return sortEntries(entries)
    .map((entry) => `- ${TYPE_LABELS[entry.type]}, ${formatDay(entry.date)}: ${entry.title}${entry.note ? `. ${entry.note.replace(/\s+/g, " ")}` : ""}`)
    .join("\n");
}
