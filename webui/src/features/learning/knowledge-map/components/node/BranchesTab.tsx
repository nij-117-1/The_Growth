/**
 * The points under this one: add by hand, or break the point down into knowledge subpoints with an
 * optional query of the learner's own. Also the "write what you know" form shown with the notes.
 * Subpoints are never added on their own.
 */
"use client";

import { useState } from "react";
import { ChevronRight, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AddPointForm } from "@/features/learning/roadmap/components/AddPointForm";
import { VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";
import { newNode } from "../../lib/node-ops";
import { KIND_LABEL, SUGGEST_MODES, type Suggestion } from "../../types";
import type { NodeController } from "./controller";
import { Notice, Working } from "./Notice";

export function BranchesTab({ c }: { c: NodeController }) {
  const { node, ui, patch } = c;
  const busy = ui.busy !== null;
  const full = c.room === 0;

  return (
    <div className="space-y-5">
      {c.room === 0 && (
        <p role="status" className="text-sm text-destructive">
          This map is full. Delete or merge some points to add more.
        </p>
      )}
      <section aria-labelledby="by-hand-title" className="space-y-2">
        <h3 id="by-hand-title" className="text-sm font-semibold">
          Add your own subpoint
        </h3>
        <AddPointForm
          placeholder="Branch title…"
          submitLabel="Add"
          disabled={c.locked || full}
          onSubmit={(title) => void c.add([newNode(title)])}
        />
      </section>
      {node.subtopics.length > 0 && (
        <section aria-labelledby="branches-title" className="space-y-1 border-t border-border pt-4">
          <h3 id="branches-title" className="text-sm font-semibold">
            Branches ({node.subtopics.length})
          </h3>
          <ul>
            {node.subtopics.map((child) => (
              <li key={child.id}>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto min-h-11 w-full justify-between gap-2 whitespace-normal text-left md:min-h-8 max-md:min-h-11"
                  onClick={() => c.select(child.id)}
                >
                  <span className="min-w-0 break-words">{child.title}</span>
                  <ChevronRight className="size-4 shrink-0" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="border-t border-border pt-4" open={node.subtopics.length === 0 || ui.suggestions !== null}>
        <summary className="min-h-6 max-md:min-h-11 max-md:content-center cursor-pointer text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Break this down into subpoints
        </summary>
        <div className="space-y-4 pt-3">
        <p className="text-xs text-muted-foreground">
          Knowledge only: each subpoint explains one part of this point. Nothing is added until you pick it.
        </p>
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-muted-foreground">Break it into</legend>
        <div className="flex flex-wrap gap-2">
          {SUGGEST_MODES.map((mode) => (
            <label
              key={mode}
              className={cn(
                "flex min-h-11 cursor-pointer items-center rounded-full border border-border px-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring md:min-h-8 max-md:min-h-11",
                ui.mode === mode && "border-primary bg-primary/10 font-medium",
              )}
            >
              <input type="radio" name="suggest-mode" className="sr-only" checked={ui.mode === mode} onChange={() => patch({ mode })} />
              {mode === "topic" ? "Subpoints" : `${KIND_LABEL[mode]}s`}
            </label>
          ))}
        </div>
        </fieldset>
        <div className="space-y-1">
          <Label htmlFor="breakdown-query" className="text-xs font-medium text-muted-foreground">
            Your own query (optional)
          </Label>
          <Input
            id="breakdown-query"
            placeholder="For example: the parts I need for an exam, or how it works step by step"
            value={ui.focus}
            maxLength={500}
            onChange={(event) => patch({ focus: event.target.value })}
            className="h-11 sm:h-11 md:h-8 max-md:h-11"
          />
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-6 max-md:min-h-11">
          <Checkbox checked={ui.depth === 2} onCheckedChange={(value) => patch({ depth: value === true ? 2 : 1 })} />
          Go two levels deep
        </label>
        <Button
          type="button"
          variant="outline"
          className="h-11 sm:h-11 w-full gap-2 md:h-9"
          disabled={busy || c.locked || full}
          onClick={() => void c.suggest()}
        >
          <Wand2 className="size-4" aria-hidden /> {ui.suggestions ? "Break down again" : "Break down"}
        </Button>
        <p className="text-xs text-muted-foreground">
          AI-generated. This point, its path, your notes and your query are sent to the AI model. Check anything important before you keep it.
        </p>
        {ui.busy === "suggest" && <Working>Breaking this point down…</Working>}
        <Notice value={ui.notice.suggest} />
        {ui.suggestions && ui.busy !== "suggest" && <Picker key={ui.suggestions.map((s) => s.title).join("|")} c={c} items={ui.suggestions} />}
        </div>
      </details>
    </div>
  );
}

export function KnowForm({ c }: { c: NodeController }) {
  const { ui, patch } = c;
  const canGrow = ui.know.trim().length > 0 && ui.busy === null && !c.locked && c.room > 0;

  return (
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (canGrow) void c.grow();
        }}
      >
        <Label htmlFor="knowledge-text" className="text-sm font-semibold">
          What do you already know about this?
        </Label>
        <p id="knowledge-text-hint" className="text-xs text-muted-foreground">
          What you know is saved as your notes, and branches are added from it. Ctrl or Cmd + Enter sends.
        </p>
        <VoiceTextarea
          id="knowledge-text"
          value={ui.know}
          onChange={(event) => patch({ know: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              if (canGrow) void c.grow();
            }
          }}
          rows={4}
          maxLength={4000}
          placeholder="For example: it is how a function gets its input and returns output…"
          aria-describedby="knowledge-text-hint"
          disabled={ui.busy === "grow"}
        />
        {ui.busy === "grow" && <Working>Adding branches from your text…</Working>}
        <Notice value={ui.notice.grow} />
        <Button type="submit" className="h-11 sm:h-11 w-full gap-2 md:h-9" disabled={!canGrow}>
          <Sparkles className="size-4" aria-hidden /> Save and add branches
        </Button>
      </form>
  );
}

function Picker({ c, items }: { c: NodeController; items: Suggestion[] }) {
  const have = new Set(c.node.subtopics.map((child) => child.title.trim().toLowerCase()));
  const fresh = items.filter((item) => !have.has(item.title.trim().toLowerCase()));
  const [picked, setPicked] = useState<Set<string>>(() => new Set(fresh.map((item) => item.title)));
  const chosen = fresh.filter((item) => picked.has(item.title));
  const size = chosen.reduce((total, item) => total + 1 + item.children.length, 0);

  if (fresh.length === 0) return <p className="text-sm text-muted-foreground">You already have all of these.</p>;

  const addChosen = () => {
    const kind = c.ui.mode;
    const added = c.add(
      chosen.map((item) =>
        newNode(item.title, {
          origin: "ai",
          kind,
          summary: item.explanation,
          subtopics: item.children.map((title) => newNode(title, { origin: "ai" })),
        }),
      ),
    );
    // Keep the list when nothing could be added, so it can be tried again.
    if (added > 0) c.patch({ suggestions: null });
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Tick the subpoints to keep. Each one is added as a branch you can read, edit or delete.
      </p>
      <ul className="space-y-2">
        {fresh.map((item) => {
          const on = picked.has(item.title);
          return (
            <li key={item.title}>
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring max-md:min-h-11",
                  on ? "border-primary/50 bg-primary/5" : "border-border bg-card",
                )}
              >
                <Checkbox
                  className="mt-0.5"
                  checked={on}
                  onCheckedChange={(value) =>
                    setPicked((current) => {
                      const next = new Set(current);
                      if (value === true) next.add(item.title);
                      else next.delete(item.title);
                      return next;
                    })
                  }
                />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block break-words text-sm font-semibold">{item.title}</span>
                  {item.explanation && <span className="block break-words text-sm text-muted-foreground">{item.explanation}</span>}
                  {item.children.length > 0 && (
                    <span className="block break-words pt-1 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">Breaks down into:</span> {item.children.join(" · ")}
                    </span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {size > c.room && <p className="text-sm text-destructive">Only {c.room} more points fit. Untick some.</p>}
      <div className="flex gap-2">
        <Button type="button" className="h-11 sm:h-11 flex-1 md:h-8" disabled={chosen.length === 0 || size > c.room || c.locked} onClick={addChosen}>
          Add {chosen.length} selected
        </Button>
        <Button type="button" variant="ghost" className="h-11 sm:h-11 md:h-8 max-md:h-11" onClick={() => c.patch({ suggestions: null })}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
