"use client";

// src/features/notes/components/NoteSidePanel.tsx
/** Outline, backlinks and tags for the open note. */
import type { ReactNode } from "react";
import { Hash, Link2, ListTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NoteHeading } from "../types";
import { cn } from "@/lib/utils";

interface NoteSidePanelProps {
  outline: NoteHeading[];
  backlinks: string[];
  tags: { tag: string; count: number }[];
  activeTag: string | null;
  tagNotes: string[];
  onJumpToHeading: (line: number) => void;
  /** For example "120 words · edited 3 Jan, 14:05". */
  summary: string;
  onOpenNote: (path: string) => void;
  onSelectTag: (tag: string | null) => void;
}

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function NoteSidePanel({
  outline,
  backlinks,
  tags,
  activeTag,
  tagNotes,
  onJumpToHeading,
  onOpenNote,
  onSelectTag,
  summary,
}: NoteSidePanelProps) {
  return (
    <div className="space-y-6">
      <p className="text-xs text-muted-foreground">{summary}</p>
      <Section title="Outline" icon={<ListTree aria-hidden="true" className="h-3.5 w-3.5" />}>
        {outline.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add a heading to see the outline.</p>
        ) : (
          <ul className="space-y-0.5">
            {outline.map((h, i) => (
              <li key={`${h.slug}-${i}`}>
                <button
                  type="button"
                  onClick={() => onJumpToHeading(h.line)}
                  style={{ paddingLeft: `${(h.level - 1) * 10}px` }}
                  className="w-full truncate rounded px-1 py-0.5 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {h.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Backlinks" icon={<Link2 aria-hidden="true" className="h-3.5 w-3.5" />}>
        {backlinks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No other note links here yet.</p>
        ) : (
          <ul className="space-y-0.5">
            {backlinks.map((path) => (
              <li key={path}>
                <button
                  type="button"
                  onClick={() => onOpenNote(path)}
                  className="w-full truncate rounded px-1 py-0.5 text-left text-sm text-primary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {path.replace(/\.md$/i, "")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Tags" icon={<Hash aria-hidden="true" className="h-3.5 w-3.5" />}>
        {tags.length === 0 ? (
          <p className="text-sm text-muted-foreground">Type #tag in a note to tag it.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {tags.map(({ tag, count }) => (
              <button
                key={tag}
                type="button"
                aria-pressed={activeTag === tag}
                onClick={() => onSelectTag(activeTag === tag ? null : tag)}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-xs focus-visible:ring-2 focus-visible:ring-ring",
                  activeTag === tag ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                #{tag} <span className="opacity-70">({count})</span>
              </button>
            ))}
          </div>
        )}
        {activeTag ? (
          <div className="space-y-1 pt-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Notes tagged #{activeTag}</p>
              <Button variant="ghost" size="sm" onClick={() => onSelectTag(null)}>
                Clear
              </Button>
            </div>
            <ul className="space-y-0.5">
              {tagNotes.map((path) => (
                <li key={path}>
                  <button
                    type="button"
                    onClick={() => onOpenNote(path)}
                    className="w-full truncate rounded px-1 py-0.5 text-left text-sm text-primary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {path.replace(/\.md$/i, "")}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Section>
    </div>
  );
}
