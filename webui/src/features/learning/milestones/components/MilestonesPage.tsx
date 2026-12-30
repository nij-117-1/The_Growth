// Adopted design (design-lab, 2026-12-30). Differs on purpose: with no subject, the empty state is actionable (Add a subject opens the subject form inline, then selects it) and shows a fixed example ladder that is never saved; a "Next up" panel leads the ladder with the one next step (start it, or jump to its card to add evidence and mark it achieved).
// src/features/learning/milestones/components/MilestonesPage.tsx
/**
 * Milestones & Portfolio. Desktop: the ladder of milestones on the left, the suggest and add panel
 * on the right. Phones: one column, with the suggest panel first while the ladder is empty. A second
 * tab shows the portfolio of achieved milestones with their evidence.
 *
 * Every change goes through a Server Action that returns the saved list, so what is on screen is what
 * is stored. The server read time (`asOf`) arrives as data; nothing here reads the clock.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Sparkles, Target, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/features/common/components/states";
import { selectMasterSubject } from "@/features/master-subject/actions/master-subjects";
import { MasterSubjectFormDialog } from "@/features/master-subject/components/master-subject-form-dialog";
import { RiskSafetyCard } from "@/features/master-subject/components/safety-card";
import { skillRisk } from "@/features/master-subject/lib/risk";
import { MASTER_SUBJECT_CHANGED_EVENT, notifyMasterSubjectChanged, type MasterSubjectView } from "@/features/master-subject/types";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  addEvidenceAction,
  addMilestonesAction,
  deleteMilestoneAction,
  loadMilestonesAction,
  moveMilestoneAction,
  removeEvidenceAction,
  setMilestoneStatusAction,
  updateMilestoneAction,
} from "../actions";
import type { ActionResult, Milestone, MilestoneDraft, MilestoneStatus, MilestonesData, TreeOption } from "../types";
import { nextMilestone, progressPercent, sortMilestones } from "../lib/milestones";
import { describeLink } from "../lib/tree-link";
import type { PathLink } from "@/features/growth/lib/links";
import { EMPTY_DRAFT } from "./DraftFields";
import { ExampleLadder } from "./ExampleLadder";
import { MilestoneCard } from "./MilestoneCard";
import { MilestoneFormDialog } from "./MilestoneFormDialog";
import { PathSteps } from "./PathSteps";
import { PortfolioView } from "./PortfolioView";
import { SuggestPanel } from "./SuggestPanel";

interface MilestonesPageProps {
  initial: ActionResult<MilestonesData>;
  /** The active My Path, offered as milestones. Null or absent when there is none. */
  path?: PathLink | null;
}

const OFFLINE = "Could not reach the server. Check your connection and try again.";

type FormTarget = { mode: "add"; key: number } | { mode: "edit"; milestone: Milestone };

/** The saved tree link, without a tree or skill that has since been deleted. */
function liveLink(milestone: Milestone, trees: readonly TreeOption[]): { treeId?: string; nodeId?: string } {
  const link = describeLink(milestone, trees);
  if (!link?.broken) return { treeId: milestone.treeId, nodeId: milestone.nodeId };
  return link.topic ? { treeId: milestone.treeId } : {};
}

export function MilestonesPage({ initial, path = null }: MilestonesPageProps) {
  const [data, setData] = useState<MilestonesData | null>(initial.ok ? initial.data : null);
  const [milestones, setMilestones] = useState<Milestone[]>(initial.ok ? sortMilestones(initial.data.milestones) : []);
  const [loadError, setLoadError] = useState<string | null>(initial.ok ? null : initial.error);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; undoId?: string } | null>(null);
  const [form, setForm] = useState<FormTarget | null>(null);
  const [tab, setTab] = useState("ladder");
  const [addDraft, setAddDraft] = useState<MilestoneDraft | null>(null);
  // Phones only: once a ladder exists, the suggest panel stays closed until asked for, so it is not buried under the list.
  const [suggestOpen, setSuggestOpen] = useState(false);
  // The "Add a subject" action in the empty state (the same form as the navbar's).
  const [addingSubject, setAddingSubject] = useState(false);
  /** The name of a subject being made active, so the gap before the ladder appears has a status. */
  const [selecting, setSelecting] = useState<string | null>(null);

  const subject = data?.subject ?? null;
  const trees = data?.trees ?? [];
  const busy = saving || loading;
  const risk = skillRisk(subject?.name);

  const reload = useCallback(async () => {
    setLoading(true);
    const result = await loadMilestonesAction().catch(() => ({ ok: false as const, error: OFFLINE }));
    setLoading(false);
    if (result.ok) {
      setData(result.data);
      setMilestones(sortMilestones(result.data.milestones));
      setLoadError(null);
      setError(null);
      setNotice(null);
      setForm(null);
      setAddDraft(null);
    } else {
      setLoadError(result.error);
    }
  }, []);

  // The navbar switcher changes the master subject: load that subject's milestones.
  useEffect(() => {
    const onChange = () => void reload();
    window.addEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
  }, [reload]);

  /** Runs one change. Returns an error message or null. `local` keeps the error out of the page banner (a dialog shows it). */
  const apply = useCallback(
    async (change: (subjectId: string) => Promise<ActionResult<Milestone[]>>, local = false): Promise<string | null> => {
      if (!subject) return "Choose a master subject first from the Learn page.";
      setSaving(true);
      setError(null);
      setNotice(null);
      const result = await change(subject.id).catch(() => ({ ok: false as const, error: OFFLINE }));
      setSaving(false);
      if (!result.ok) {
        if (!local) setError(result.error);
        return result.error;
      }
      setMilestones(sortMilestones(result.data));
      return null;
    },
    [subject],
  );

  /** A new subject is made the active one, then the page reloads its milestones for it. */
  async function chooseNewSubject(saved: MasterSubjectView) {
    setAddingSubject(false);
    setSelecting(saved.name);
    const result = await selectMasterSubject(saved.id).catch(() => ({ ok: false as const, error: OFFLINE }));
    if (!result.ok) {
      setSelecting(null);
      setError(result.error);
      return;
    }
    notifyMasterSubjectChanged();
  }

  async function setStatus(m: Milestone, status: MilestoneStatus, reflection?: string) {
    const failed = await apply((id) => setMilestoneStatusAction(id, m.id, status, reflection));
    if (failed) return;
    if (status === "achieved") setNotice({ text: `“${m.title}” marked achieved.`, undoId: m.id });
    else if (m.status === "achieved") setNotice({ text: `“${m.title}” is back to “working on it”.` });
  }

  const pct = progressPercent(milestones);
  const achieved = milestones.filter((m) => m.status === "achieved").length;
  const next = nextMilestone(milestones);

  if (!data) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {loadError ?? "Milestones could not be loaded."}
        </p>
        <Button type="button" className="min-h-11 md:min-h-8" disabled={loading} onClick={() => void reload()}>
          {loading ? "Loading…" : "Try again"}
        </Button>
      </div>
    );
  }

  const suggestFirst = milestones.length === 0 ? "order-first lg:order-none" : "";
  const suggestPhone = milestones.length === 0 ? "" : suggestOpen ? "max-md:order-first" : "max-md:hidden";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 max-md:space-y-4">
      <header className="space-y-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight max-md:text-xl">Milestones & Portfolio</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            <span className={milestones.length > 0 ? "max-md:hidden" : undefined}>Prove you are levelling up. Set things you can be seen to do, work on the next one, and keep the evidence as your portfolio.</span>
            {subject ? <> Subject: <span className="font-medium text-foreground">{subject.name}</span>.</> : null}
          </p>
        </div>
        {subject && milestones.length > 0 ? (
          <div className="max-w-xl space-y-1.5">
            <Progress value={pct} aria-label="Milestones achieved" />
            <p role="status" className="text-sm text-muted-foreground max-md:[overflow-wrap:anywhere]">
              {achieved} of {milestones.length} achieved ({pct}%){next ? <> · Next: <span className="text-foreground">{next.title}</span></> : " · All done"}
            </p>
          </div>
        ) : null}
      </header>

      {risk ? <RiskSafetyCard risk={risk} /> : null}

      {loading ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
          Loading this subject’s milestones…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-md border border-success/30 bg-success/10 p-3 text-sm">
          {notice.text}
          {notice.undoId ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 md:min-h-8"
              disabled={busy}
              onClick={() => {
                const target = milestones.find((m) => m.id === notice.undoId);
                if (target) void setStatus(target, "working");
              }}
            >
              <Undo2 className="mr-1.5 h-4 w-4" aria-hidden />
              Undo
            </Button>
          ) : null}
        </p>
      ) : null}

      {!subject ? (
        <div className="space-y-4">
          {selecting ? (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
              Setting “{selecting}” as your subject…
            </p>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
            <EmptyState
              icon={Target}
              title="Choose a subject to start your ladder"
              action={
                <>
                  <Button type="button" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => setAddingSubject(true)}>
                    <Plus className="mr-1.5 h-4 w-4" aria-hidden />
                    Add a subject
                  </Button>
                  <Link href="/learn" className="inline-flex min-h-11 items-center px-2 text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-8">
                    Go to Learning
                  </Link>
                </>
              }
            >
              A milestone belongs to one subject, such as “Figure drawing”. Add one here, or pick one from the subject switcher at the top of the page. Then suggest a ladder with AI, or write your own steps.
            </EmptyState>
            <ExampleLadder />
            <MasterSubjectFormDialog open={addingSubject} onOpenChange={setAddingSubject} subject={null} onSaved={(saved) => void chooseNewSubject(saved)} />
          </div>
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="print:hidden max-md:h-12! max-md:w-full">
            <TabsTrigger value="ladder" className="min-h-11 md:min-h-0">Milestones ({milestones.length})</TabsTrigger>
            <TabsTrigger value="portfolio" className="min-h-11 md:min-h-0">Portfolio ({achieved})</TabsTrigger>
          </TabsList>

          <TabsContent value="ladder" className="mt-4">
            <div className="grid gap-6 max-md:grid-cols-1 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
              <div className="space-y-3 max-md:min-w-0">
                {next ? (
                  <section aria-labelledby="next-up-heading" className="space-y-2 rounded-xl border border-primary/50 bg-card p-4 max-md:p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      <Target className="h-3.5 w-3.5" aria-hidden />
                      Next up
                    </p>
                    <h2 id="next-up-heading" className="text-base font-semibold leading-snug max-md:[overflow-wrap:anywhere]">
                      {next.title}
                    </h2>
                    <p className="text-sm">{next.criterion}</p>
                    {next.status === "not_started" ? (
                      <Button type="button" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => void setStatus(next, "working")}>
                        Start working on it
                      </Button>
                    ) : (
                      <Button asChild variant="outline" className="min-h-11 md:min-h-8">
                        <a href={`#milestone-${next.id}`}>Go to it: add evidence, then mark it achieved</a>
                      </Button>
                    )}
                  </section>
                ) : null}
                <div className="flex items-center justify-between gap-2 max-md:flex-wrap">
                  <h2 className="text-base font-semibold">Your ladder</h2>
                  <Button type="button" variant="outline" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => setForm({ mode: "add", key: milestones.length })}>
                    <Plus className="mr-1.5 h-4 w-4" aria-hidden />
                    Add milestone
                  </Button>
                  {milestones.length > 0 ? (
                    <Button type="button" variant="secondary" className="min-h-11 w-full md:hidden" aria-expanded={suggestOpen} aria-controls="suggest-panel" onClick={() => setSuggestOpen((open) => !open)}>
                      <Sparkles className="mr-1.5 h-4 w-4" aria-hidden />
                      {suggestOpen ? "Hide suggestions" : "Suggest with AI"}
                    </Button>
                  ) : null}
                </div>
                {milestones.length === 0 ? (
                  <EmptyResult
                    icon={Target}
                    title="No milestones yet"
                    description={"Suggest a ladder with AI, or add one yourself, such as “Can draw a head in proportion from three angles”."}
                  />
                ) : (
                  <ol className="space-y-3">
                    {milestones.map((m, index) => (
                      <li key={m.id} id={`milestone-${m.id}`} className="scroll-mt-24">
                        <MilestoneCard
                          milestone={m}
                          index={index}
                          total={milestones.length}
                          trees={trees}
                          busy={busy}
                          isNext={next?.id === m.id}
                          onStatus={(status, reflection) => void setStatus(m, status, reflection)}
                          onMove={(direction) => void apply((id) => moveMilestoneAction(id, m.id, direction))}
                          onEdit={() => setForm({ mode: "edit", milestone: m })}
                          onDelete={() => void apply((id) => deleteMilestoneAction(id, m.id))}
                          onAddEvidence={(draft) => apply((id) => addEvidenceAction(id, m.id, draft), true)}
                          onRemoveEvidence={(evidenceId) => void apply((id) => removeEvidenceAction(id, m.id, evidenceId))}
                        />
                      </li>
                    ))}
                  </ol>
                )}
                {path ? (
                  <PathSteps
                    path={path}
                    milestones={milestones}
                    subjectName={subject.name}
                    disabled={busy}
                    onAdd={(draft) => void apply((id) => addMilestonesAction(id, [draft]))}
                  />
                ) : null}
              </div>
              <div id="suggest-panel" className={`${suggestFirst} ${suggestPhone} lg:sticky lg:top-4`}>
                <SuggestPanel
                  key={subject.id}
                  subject={subject}
                  trees={trees}
                  disabled={busy}
                  onAccept={(drafts) => apply((id) => addMilestonesAction(id, drafts), true)}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="portfolio" className="mt-4">
            <PortfolioView milestones={milestones} subjectName={subject.name} />
          </TabsContent>
        </Tabs>
      )}

      {subject && form ? (
        <MilestoneFormDialog
          key={form.mode === "edit" ? form.milestone.id : `add-${form.key}`}
          open
          onOpenChange={(open) => (open ? undefined : setForm(null))}
          title={form.mode === "edit" ? "Edit milestone" : "Add milestone"}
          initial={
            form.mode === "edit"
              ? {
                  title: form.milestone.title,
                  skill: form.milestone.skill,
                  criterion: form.milestone.criterion,
                  verification: form.milestone.verification,
                  ...liveLink(form.milestone, trees),
                }
              : (addDraft ?? { ...EMPTY_DRAFT, skill: subject.name })
          }
          trees={trees}
          onDraftChange={form.mode === "add" ? setAddDraft : undefined}
          onSave={async (draft: MilestoneDraft) => {
            const failed = await apply(
              (id) => (form.mode === "edit" ? updateMilestoneAction(id, form.milestone.id, draft) : addMilestonesAction(id, [draft])),
              true,
            );
            if (!failed && form.mode === "add") setAddDraft(null);
            return failed;
          }}
        />
      ) : null}

    </div>
  );
}
