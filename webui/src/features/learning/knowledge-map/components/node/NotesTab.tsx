/** The learner's own notes (Markdown), kept apart from AI or imported reference text. */
"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { NOTES_MAX } from "../../types";
import { NodeMarkdown } from "../NodeMarkdown";
import { KnowForm } from "./BranchesTab";
import type { NodeController } from "./controller";

export function NotesTab({ c }: { c: NodeController }) {
  const { node, ui, patch } = c;
  const draft = ui.notesDraft;

  return (
    <div className="space-y-5">
      <KnowForm c={c} />
      <section aria-labelledby="notes-title" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 id="notes-title" className="text-sm font-semibold">
            Your notes
          </h3>
          {draft === null && (
            <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 gap-2 md:h-8" disabled={c.locked} onClick={() => patch({ notesDraft: node.notes })}>
              <Pencil className="size-3.5" aria-hidden /> {node.notes ? "Edit" : "Write"}
            </Button>
          )}
        </div>
        {draft !== null ? (
          <form
            className="space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              c.change((current) => ({ ...current, notes: draft.trim() }));
              patch({ notesDraft: null });
            }}
          >
            <VoiceTextarea
              aria-label={`Notes for ${node.title}`}
              aria-describedby="notes-count"
              rows={8}
              value={draft}
              maxLength={NOTES_MAX}
              onChange={(event) => patch({ notesDraft: event.target.value })}
            />
            <p id="notes-count" className="text-xs text-muted-foreground">
              Markdown works. {draft.length} of {NOTES_MAX} characters.
            </p>
            <div className="flex gap-2">
              <Button type="submit" className="h-11 sm:h-11 md:h-8 max-md:h-11" disabled={c.locked}>
                Save notes
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-8 max-md:h-11" onClick={() => patch({ notesDraft: null })}>
                Cancel
              </Button>
            </div>
          </form>
        ) : node.notes ? (
          <NodeMarkdown content={node.notes} />
        ) : (
          <p className="text-sm text-muted-foreground">Nothing written yet. Explaining it in your own words is how you find the gaps.</p>
        )}
      </section>

      {node.summary && (
        <section aria-labelledby="reference-title" className="space-y-2 rounded-lg border border-dashed border-border p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 id="reference-title" className="text-sm font-semibold">
              Reference ({node.origin === "ai" ? "AI-generated" : "imported"})
            </h3>
            <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-11 md:h-7 max-md:h-11" disabled={c.locked} onClick={() => c.change((current) => ({ ...current, summary: "" }))}>
              Remove
            </Button>
          </div>
          <NodeMarkdown content={node.summary} listen />
        </section>
      )}
    </div>
  );
}
