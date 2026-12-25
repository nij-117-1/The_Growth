// src/features/learning/milestones/components/SuggestPanel.tsx
/**
 * AI milestone suggestions. The learner names a topic (or picks a skill-tree skill), gets 4 to 8
 * ordered milestones, edits or unticks them, and only then saves. Nothing is saved before Accept.
 */
"use client";

import { useState, useTransition } from "react";
import { Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { suggestMilestonesAction } from "../actions";
import { LIMITS, type MilestoneDraft, type MilestoneSuggestion, type SubjectInfo, type SuggestionBatch, type TreeOption } from "../types";
import { validateDraft } from "../lib/milestones";
import { DraftFields } from "./DraftFields";
import { Field, SelectBox } from "./bits";

interface SuggestPanelProps {
  subject: SubjectInfo | null;
  trees: readonly TreeOption[];
  disabled: boolean;
  /** Saves the accepted milestones. Returns an error message, or null when saved. */
  onAccept: (drafts: MilestoneDraft[]) => Promise<string | null>;
}

interface Row {
  draft: MilestoneDraft;
  why: string;
  difficulty: number;
  include: boolean;
}

function toRow(s: MilestoneSuggestion): Row {
  const { why, difficulty, ...draft } = s;
  return { draft, why, difficulty, include: true };
}

export function SuggestPanel({ subject, trees, disabled, onAccept }: SuggestPanelProps) {
  const [topic, setTopic] = useState(subject?.name ?? "");
  const [treeId, setTreeId] = useState("");
  const [nodeId, setNodeId] = useState("");
  const [batch, setBatch] = useState<SuggestionBatch | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** A save problem, shown beside the Accept button and on the row it belongs to. */
  const [rowError, setRowError] = useState<{ row: number; field?: keyof MilestoneDraft; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const tree = trees.find((t) => t.id === treeId);
  const physical = subject?.kind === "physical" || subject?.kind === "mixed";
  const busy = pending || saving;

  function generate() {
    setError(null);
    setRowError(null);
    startTransition(async () => {
      const result = await suggestMilestonesAction({ topic, treeId: treeId || undefined, nodeId: nodeId || undefined }).catch(
        () => ({ ok: false as const, error: "Could not reach the server. Your topic is kept; try again." }),
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBatch(result.data);
      setRows(result.data.suggestions.map(toRow));
    });
  }

  async function accept() {
    const chosen = rows.filter((r) => r.include);
    if (chosen.length === 0) {
      setRowError({ row: -1, message: "Tick at least one milestone to save." });
      return;
    }
    const drafts: MilestoneDraft[] = [];
    for (const row of chosen) {
      const checked = validateDraft(row.draft);
      if (!checked.ok) {
        const index = rows.indexOf(row);
        setRowError({ row: index, field: checked.field, message: `Step ${index + 1}: ${checked.error}` });
        return;
      }
      drafts.push(checked.value);
    }
    setSaving(true);
    setError(null);
    setRowError(null);
    const failed = await onAccept(drafts);
    setSaving(false);
    if (failed) {
      setRowError({ row: -1, message: failed });
      return;
    }
    setBatch(null);
    setRows([]);
    setTopic("");
  }

  return (
    <section aria-labelledby="suggest-heading" className="space-y-4 rounded-lg border border-border bg-card p-4">
      <div>
        <h2 id="suggest-heading" className="flex items-center gap-2 text-base font-semibold">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden />
          Suggest milestones
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Get an ordered ladder of 4 to 8 level-ups to edit. Nothing is saved until you accept.</p>
      </div>

      <div className="space-y-3">
        <Field label="Topic or skill" htmlFor="suggest-topic">
          <Input id="suggest-topic" value={topic} maxLength={LIMITS.topic} placeholder="e.g. Boxing defence, Figure drawing" disabled={disabled || busy} onChange={(e) => setTopic(e.target.value)} />
        </Field>
        {trees.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Field label="Or a skill tree" htmlFor="suggest-tree">
              <SelectBox
                id="suggest-tree"
                value={treeId}
                disabled={disabled || busy}
                onChange={(e) => {
                  setTreeId(e.target.value);
                  setNodeId("");
                }}
              >
                <option value="">None</option>
                {trees.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.topic}
                  </option>
                ))}
              </SelectBox>
            </Field>
            <Field label="Tree skill" htmlFor="suggest-node">
              <SelectBox id="suggest-node" value={nodeId} disabled={disabled || busy || !tree} onChange={(e) => setNodeId(e.target.value)}>
                <option value="">Whole tree</option>
                {tree?.skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SelectBox>
            </Field>
          </div>
        ) : null}
        {physical ? (
          <p className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-sm">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>This subject is physical. The ladder will start with safe basics. You can check each step yourself, for example by filming. This cannot confirm your form is safe: stop if something hurts, and see a health professional for pain or injury.</span>
          </p>
        ) : null}
        <Button type="button" className="min-h-11 w-full md:min-h-8" disabled={disabled || busy || !subject || (topic.trim().length < 2 && !treeId)} onClick={generate}>
          {pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          {pending ? "Writing your milestones…" : batch ? "Suggest again (replaces the list below)" : "Suggest milestones"}
        </Button>
        <p className="text-xs text-muted-foreground">
          Sent to the AI model for your account: the topic, the chosen tree skill’s text, the titles of milestones you already have, and your master subject
          {subject ? ` (${subject.name}, ${subject.kind}, with its profile and any constraints you entered)` : ""}.
        </p>
      </div>

      {pending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Asking the AI for a milestone ladder… your topic stays here.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {batch ? (
        <div className="space-y-4">
          <div className="space-y-2 rounded-md bg-muted/40 p-3 text-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">AI-generated · check before you accept</p>
            <MarkdownContent content={batch.reasoning} listen={false} />
            {batch.safetyNote ? (
              <div className="flex gap-2 text-sm">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <div className="min-w-0 flex-1">
                  <MarkdownContent content={batch.safetyNote} listen={false} />
                </div>
              </div>
            ) : null}
          </div>
          <ol className="space-y-3">
            {rows.map((row, i) => (
              <li key={i} className="space-y-2 rounded-md border border-border p-3">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium md:min-h-0">
                  <Checkbox
                    checked={row.include}
                    disabled={busy}
                    onCheckedChange={(v) => setRows((all) => all.map((r, j) => (j === i ? { ...r, include: v === true } : r)))}
                    aria-label={`Include milestone ${i + 1}`}
                  />
                  Step {i + 1} · difficulty {row.difficulty} of 5
                </label>
                <DraftFields
                  idPrefix={`sug-${i}`}
                  draft={row.draft}
                  trees={trees}
                  hideLink
                  disabled={busy || !row.include}
                  invalid={rowError?.row === i ? rowError : null}
                  onChange={(draft) => {
                    setRowError(null);
                    setRows((all) => all.map((r, j) => (j === i ? { ...r, draft } : r)));
                  }}
                />
                {row.why ? (
                  <div className="text-xs text-muted-foreground">
                    <span>Why here: </span>
                    <MarkdownContent content={row.why} listen={false} />
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
          {rowError ? (
            <p role="alert" className="text-sm text-destructive">
              {rowError.message}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="min-h-11 md:min-h-8" disabled={busy || disabled} onClick={accept}>
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
              {saving ? "Saving…" : `Accept ${rows.filter((r) => r.include).length} milestones`}
            </Button>
            <Button type="button" variant="outline" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => { setBatch(null); setRows([]); setRowError(null); }}>
              Discard
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
