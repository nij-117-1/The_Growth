// src/features/learning/one-percent/components/PlanPanel.tsx
/**
 * The plan box, kept apart from the chat. It shows the current plan by section, lets the learner
 * edit one section at a time (with a diff before they keep it), reviews the coach's proposed
 * changes one section at a time, and keeps a history of up to MAX_VERSIONS saved versions.
 * Nothing changes the saved plan until the learner keeps an edit or accepts a change.
 */
"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronDown, Loader2, Pencil, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import {
  MAX_VERSIONS,
  PLAN_SECTIONS,
  sectionTitle,
  type PlanBody,
  type PlanSectionId,
  type PlanSource,
  type PlanVersion,
  type RevisionProposal,
} from "../types";
import { changedSections, currentPlan } from "../lib/versions";
import { SectionDiff } from "./SectionDiff";

export type PlanBusy = "plan" | "revise" | "save" | "restore" | null;

export type PlanSave = (changes: Partial<PlanBody>, source: Extract<PlanSource, "edited" | "revised">) => Promise<boolean>;

export interface PlanProposal extends RevisionProposal {
  key: number;
}

interface PlanPanelProps {
  versions: PlanVersion[];
  busy: PlanBusy;
  error: string | null;
  fileName: string;
  proposal: PlanProposal | null;
  onStop: () => void;
  onBuild: () => void;
  onSave: PlanSave;
  onPropose: (request: string) => Promise<boolean>;
  onDiscardProposal: () => void;
  onRestore: (versionId: string) => void;
}

const SOURCE_LABEL: Record<PlanSource, string> = {
  generated: "Created by the coach",
  edited: "Edited by you",
  revised: "Changed by the coach",
  restored: "Restored",
};

function Stamp({ iso }: { iso: string }) {
  // Rendered only after the path loads in the browser, so the local time is safe to show.
  return <time dateTime={iso}>{new Date(iso).toLocaleString()}</time>;
}

export function PlanPanel({
  versions,
  busy,
  error,
  fileName,
  proposal,
  onStop,
  onBuild,
  onSave,
  onPropose,
  onDiscardProposal,
  onRestore,
}: PlanPanelProps) {
  const plan = currentPlan(versions);
  const [editing, setEditing] = useState<{ id: PlanSectionId; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [openIds, setOpenIds] = useState<readonly PlanSectionId[]>(OPEN_SECTIONS);

  if (!plan) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6 max-md:pt-0">
          <div className="space-y-1">
            <p className="font-medium">No plan yet</p>
            <p className="text-sm text-muted-foreground">
              When you are ready, the plan appears here: what the top 1% do in this field, the few skills that matter most,
              a 4-week plan, and a daily action. You can edit any part, or ask the coach to change it.
            </p>
          </div>
          {error && <PlanError message={error} />}
          <Button onClick={onBuild} disabled={busy !== null} className="min-h-11 max-md:w-full">
            {busy === "plan" ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
            {busy === "plan" ? "Building your plan" : "Build my plan"}
          </Button>
          {busy === "plan" && (
            <p role="status" className="text-sm text-muted-foreground">
              Mapping what top practitioners do, then writing your 4-week plan. Your chat is still open.
            </p>
          )}
          {busy === "plan" && (
            <Button variant="ghost" size="sm" onClick={onStop} className="min-h-11">
              Stop waiting
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const editedChanges = editing ? changedSections(plan, { [editing.id]: editing.text }) : [];

  async function keepEdit() {
    if (!editing) return;
    setSaving(true);
    const saved = await onSave({ [editing.id]: editing.text }, "edited");
    setSaving(false);
    if (saved) setEditing(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">AI-generated plan. Check advice that affects your health or money.</p>
        <ResultActions getText={() => planMarkdown(plan)} filename={fileName} />
      </div>

      {error && <PlanError message={error} />}
      {(busy === "plan" || busy === "revise") && (
        <div role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
          {busy === "plan" ? "Rewriting your plan…" : "The coach is working on your change…"}
          <Button variant="ghost" size="sm" onClick={onStop} className="min-h-11">
            Stop waiting
          </Button>
        </div>
      )}

      {proposal && (
        <ProposalReview
          key={proposal.key}
          proposal={proposal}
          plan={plan}
          busy={busy === "save"}
          onSave={onSave}
          onDiscard={onDiscardProposal}
        />
      )}

      <div className="space-y-3">
        {PLAN_SECTIONS.map((section) => {
          const isEditing = editing?.id === section.id;
          return (
            <details
              key={section.id}
              open={openIds.includes(section.id)}
              onToggle={(event) => {
                const open = event.currentTarget.open;
                setOpenIds((ids) => (open === ids.includes(section.id) ? ids : open ? [...ids, section.id] : ids.filter((id) => id !== section.id)));
              }}
              className="group rounded-xl border border-border bg-card"
            >
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-4 py-3 font-medium">
                {section.title}
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
              </summary>
              <div className="space-y-3 border-t border-border px-4 py-4">
                {isEditing ? (
                  <div className="space-y-3">
                    <Textarea
                      aria-label={`Edit ${section.title}`}
                      rows={8}
                      value={editing.text}
                      onChange={(event) => setEditing({ id: section.id, text: event.target.value })}
                      maxLength={4000}
                    />
                    {editedChanges.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">Your changes</p>
                        <SectionDiff before={plan[section.id]} after={editing.text} />
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No changes yet.</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => void keepEdit()} disabled={saving || editedChanges.length === 0} className="min-h-11">
                        {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
                        Keep changes
                      </Button>
                      <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving} className="min-h-11">
                        <X aria-hidden />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <MarkdownContent content={plan[section.id]} listen={false} />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditing({ id: section.id, text: plan[section.id] })}
                      disabled={busy !== null || editing !== null}
                      aria-label={`Edit ${section.title}`}
                      className="min-h-11"
                    >
                      <Pencil aria-hidden />
                      Edit
                    </Button>
                  </>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <AskCoach busy={busy === "revise"} onPropose={onPropose} disabled={proposal !== null || busy !== null} />

      <VersionHistory versions={versions} busy={busy !== null} onRestore={onRestore} />
    </div>
  );
}

/** The sections to act on start open; the rest are one tap away. */
const OPEN_SECTIONS: readonly PlanSectionId[] = ["four_week_plan", "daily_action"];

function planMarkdown(plan: PlanBody): string {
  return PLAN_SECTIONS.map((section) => `## ${section.title}\n\n${plan[section.id]}`).join("\n\n") + "\n";
}

function PlanError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
      {message}
    </p>
  );
}

function AskCoach({
  busy,
  disabled,
  onPropose,
}: {
  busy: boolean;
  disabled: boolean;
  onPropose: (request: string) => Promise<boolean>;
}) {
  const [request, setRequest] = useState("");

  async function ask() {
    const text = request.trim();
    if (!text) return;
    const ok = await onPropose(text);
    if (ok) setRequest("");
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-6 max-md:pt-0">
        <label htmlFor="op-revise" className="text-sm font-medium">
          Ask the coach to change the plan
        </label>
        <Textarea
          id="op-revise"
          rows={2}
          value={request}
          onChange={(event) => setRequest(event.target.value)}
          placeholder="e.g. Make week 1 lighter, I have exams that week."
          maxLength={500}
          disabled={disabled}
        />
        <p className="text-xs text-muted-foreground">
          {disabled && !busy
            ? "Finish the current step or review the proposal above first."
            : "The coach proposes changes. Nothing changes until you accept them."}
        </p>
        <Button onClick={() => void ask()} disabled={disabled || busy || request.trim().length === 0} className="min-h-11 max-md:w-full">
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
          {busy ? "Asking the coach" : "Ask the coach"}
        </Button>
      </CardContent>
    </Card>
  );
}

function ProposalReview({
  proposal,
  plan,
  busy,
  onSave,
  onDiscard,
}: {
  proposal: PlanProposal;
  plan: PlanBody;
  busy: boolean;
  onSave: PlanSave;
  onDiscard: () => void;
}) {
  const changed = changedSections(plan, proposal.changes);
  const [decisions, setDecisions] = useState<Partial<Record<PlanSectionId, "accept" | "keep">>>({});

  const accepted = changed.filter((id) => decisions[id] === "accept");
  const decided = changed.every((id) => decisions[id] !== undefined);

  function setDecision(id: PlanSectionId, value: "accept" | "keep") {
    setDecisions((current) => ({ ...current, [id]: value }));
  }

  async function apply() {
    const changes: Partial<PlanBody> = {};
    for (const id of accepted) changes[id] = proposal.changes[id];
    const saved = await onSave(changes, "revised");
    if (saved) onDiscard();
  }

  return (
    <Card className="border-primary/40">
      <CardContent className="space-y-4 pt-6 max-md:pt-0">
        <div className="space-y-1">
          <p className="text-sm font-medium">The coach proposes these changes</p>
          <div className="text-sm text-muted-foreground">
            <MarkdownContent content={proposal.summary} listen={false} />
          </div>
        </div>

        {changed.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            The coach did not change anything. Try a more specific request.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setDecisions(Object.fromEntries(changed.map((id) => [id, "accept"])))} className="min-h-11">
                Accept all
              </Button>
            </div>
            {changed.map((id) => {
              const decision = decisions[id];
              return (
                <div key={id} className="space-y-3 rounded-xl border border-border p-3">
                  <p className="font-medium">{sectionTitle(id)}</p>
                  <SectionDiff before={plan[id]} after={proposal.changes[id] ?? plan[id]} />
                  <div className="flex flex-wrap gap-2" role="group" aria-label={`Decide on ${sectionTitle(id)}`}>
                    <Button
                      size="sm"
                      variant={decision === "accept" ? "default" : "outline"}
                      aria-pressed={decision === "accept"}
                      onClick={() => setDecision(id, "accept")}
                      className="min-h-11"
                    >
                      <Check aria-hidden />
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant={decision === "keep" ? "secondary" : "outline"}
                      aria-pressed={decision === "keep"}
                      onClick={() => setDecision(id, "keep")}
                      className="min-h-11"
                    >
                      Keep my current text
                    </Button>
                  </div>
                </div>
              );
            })}
          </>
        )}

        <div className="flex flex-wrap gap-2">
          {changed.length > 0 && (
            <Button onClick={() => void apply()} disabled={busy || accepted.length === 0} className="min-h-11 max-md:w-full">
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
              {decided ? `Apply ${accepted.length} accepted` : `Apply ${accepted.length} accepted so far`}
            </Button>
          )}
          <Button variant="ghost" onClick={onDiscard} disabled={busy} className="min-h-11">
            <X aria-hidden />
            Discard proposal
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function VersionHistory({
  versions,
  busy,
  onRestore,
}: {
  versions: PlanVersion[];
  busy: boolean;
  onRestore: (versionId: string) => void;
}) {
  const [armed, setArmed] = useState<string | null>(null);

  function restoreButton(version: PlanVersion): ReactNode {
    if (armed === version.id) {
      return (
        <Button
          size="sm"
          variant="destructive"
          disabled={busy}
          onClick={() => {
            setArmed(null);
            onRestore(version.id);
          }}
          className="min-h-11"
        >
          Confirm restore
        </Button>
      );
    }
    return (
      <Button size="sm" variant="outline" disabled={busy} onClick={() => setArmed(version.id)} className="min-h-11">
        <RotateCcw aria-hidden />
        Restore
      </Button>
    );
  }

  return (
    <details className="rounded-xl border border-border bg-card p-4">
      <summary className="min-h-11 cursor-pointer text-sm font-medium">
        History ({versions.length} of {MAX_VERSIONS} kept)
      </summary>
      <ol className="mt-3 space-y-2">
        {versions.map((version, index) => (
          <li
            key={version.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2 text-sm"
          >
            <span className="min-w-0">
              <Stamp iso={version.createdAt} /> · {SOURCE_LABEL[version.source]}
              {index === 0 && (
                <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium">Current</span>
              )}
            </span>
            {index > 0 && restoreButton(version)}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">
        Only the newest {MAX_VERSIONS} versions are kept. Older ones are removed when a new one is saved.
      </p>
    </details>
  );
}
