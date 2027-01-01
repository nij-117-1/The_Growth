"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the skill in use is a highlighted panel at the top
// with its board as the main action; the other skills are one-line rows with one "Use" button; Edit and Delete are
// icon buttons (Maps and trees is only on the skill in use); the empty state shows an example skill; the page says what
// goes to the AI; and the 50-skill limit is stated instead of a silently disabled button.
// src/features/skills-page/components/skills-page.tsx
/**
 * The /skills page: every skill, the one in use, and add, edit, switch and delete. The server page passes in
 * the list. Each change calls the existing master-subject actions, then refreshes so the list and the navbar agree.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Info, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/features/common/components/page-header";
import { EmptyState } from "@/features/common/components/states";
import { deleteMasterSubject, selectMasterSubject } from "@/features/master-subject/actions/master-subjects";
import { KIND_INFO } from "@/features/master-subject/components/kind-info";
import { MasterSubjectFormDialog } from "@/features/master-subject/components/master-subject-form-dialog";
import type { MasterSubjectView, MasterSubjectsState } from "@/features/master-subject/types";
import { buildSkillList, limitNotice, skillCountLabel } from "../lib/skill-list";

const ROW_BUTTON = "h-11 md:h-8";
const ICON_BUTTON = "size-11 md:size-8";

export function SkillsPage({ state }: { state: MasterSubjectsState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MasterSubjectView | null>(null);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<MasterSubjectView | null>(null);
  const list = buildSkillList(state);
  const limit = limitNotice(list.total);

  function switchTo(subject: MasterSubjectView) {
    setSwitchingId(subject.id);
    startTransition(async () => {
      const result = await selectMasterSubject(subject.id);
      setSwitchingId(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`${subject.name} is now the skill in use`);
      router.refresh();
    });
  }

  function remove(subject: MasterSubjectView) {
    startTransition(async () => {
      const result = await deleteMasterSubject(subject.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setRemoving(null);
      toast.success(`Deleted ${subject.name}. Its saved items stay, but no skill shows them now.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Layers}
        title="Skills"
        description="The skill in use is the one your tools and AI work on. Each skill's board is on the dashboard, and its maps and trees are under Learn."
        actions={
          <Button className={ROW_BUTTON} onClick={() => setCreating(true)} disabled={list.atLimit}>
            <Plus className="size-4" aria-hidden="true" /> New skill
          </Button>
        }
      />

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>
          Sent to the AI with each request: a skill&apos;s name, kind, and any goal, level, hours, equipment, constraints and notes you add.
        </span>
      </p>

      {limit && (
        <p role="status" className="rounded-xl border border-border bg-muted/50 p-3 text-sm">
          {limit}
        </p>
      )}

      {list.inUse && (
        <section aria-labelledby="skill-in-use" className="rounded-2xl border border-primary/40 bg-primary/5 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="skill-in-use" className="flex items-center gap-2 text-xs font-semibold tracking-wide text-foreground uppercase">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              In use now
            </h2>
            <div className="flex shrink-0 items-center gap-1">
              <Button variant="ghost" size="icon" className={ICON_BUTTON} onClick={() => setEditing(list.inUse)} aria-label={`Edit ${list.inUse.name}`} title="Edit">
                <Pencil className="size-4" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={`${ICON_BUTTON} text-destructive hover:text-destructive`}
                onClick={() => setRemoving(list.inUse)}
                aria-label={`Delete ${list.inUse.name}`}
                title="Delete"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight break-words">{list.inUse.name}</h3>
          <p className="text-xs text-muted-foreground">{KIND_INFO[list.inUse.kind].label}</p>
          {list.inUse.profile.goal && (
            <p className="mt-3 text-sm break-words">
              <span className="text-muted-foreground">Goal: </span>
              {list.inUse.profile.goal}
            </p>
          )}
          {list.inUse.description && <p className="mt-1 line-clamp-2 text-sm break-words text-muted-foreground">{list.inUse.description}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className={ROW_BUTTON} asChild>
              <Link href="/dashboard?view=skill">Open its board</Link>
            </Button>
            <Button variant="outline" className={ROW_BUTTON} asChild>
              <Link href={`/skills/${encodeURIComponent(list.inUse.id)}/subskills`}>Subskills</Link>
            </Button>
            <Button variant="outline" className={ROW_BUTTON} asChild>
              <Link href="/learn/knowledge-map">
                <Layers className="size-4" aria-hidden="true" /> Maps and trees
              </Link>
            </Button>
          </div>
        </section>
      )}

      {list.needsChoice && (
        <section aria-labelledby="no-skill-in-use" className="rounded-2xl border border-dashed border-border bg-card p-5">
          <h2 id="no-skill-in-use" className="font-semibold">
            No skill in use
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Pick one below. Your tools and AI work on the skill in use.</p>
        </section>
      )}

      <section aria-labelledby="skills-list-heading" className="space-y-3">
        <h2 id="skills-list-heading" className="text-sm font-medium text-muted-foreground">
          {skillCountLabel(list.total)}
        </h2>

        {list.total === 0 && (
          <div className="space-y-4">
            <EmptyState
              icon={Layers}
              title="No skills yet"
              action={
                <Button className={ROW_BUTTON} onClick={() => setCreating(true)}>
                  <Plus className="size-4" aria-hidden="true" /> Add your first skill
                </Button>
              }
            >
              A skill is the broad field you are learning, such as Spanish or Machine Learning. Add one to start.
            </EmptyState>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Example</p>
              <p className="mt-1 font-semibold">Spanish</p>
              <p className="text-xs text-muted-foreground">Knowledge · Goal: hold a five-minute conversation</p>
            </div>
          </div>
        )}

        {list.others.length > 0 && (
          <ul aria-label="Other skills" className="space-y-2">
            {list.others.map((subject) => (
              <li
                key={subject.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <h3 className="text-base font-semibold break-words">{subject.name}</h3>
                  <p className="text-xs text-muted-foreground">{KIND_INFO[subject.kind].label}</p>
                  {subject.profile.goal && (
                    <p className="line-clamp-1 text-xs break-words text-muted-foreground">Goal: {subject.profile.goal}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 sm:shrink-0">
                  <Button variant="outline" className={`${ROW_BUTTON} flex-1 sm:flex-none`} disabled={pending} onClick={() => switchTo(subject)}>
                    {switchingId === subject.id ? "Switching…" : "Use this skill"}
                  </Button>
                  <Button variant="ghost" size="icon" className={ICON_BUTTON} onClick={() => setEditing(subject)} aria-label={`Edit ${subject.name}`} title="Edit">
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`${ICON_BUTTON} text-destructive hover:text-destructive`}
                    onClick={() => setRemoving(subject)}
                    aria-label={`Delete ${subject.name}`}
                    title="Delete"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {list.total === 1 && list.inUse && (
          <p className="text-sm text-muted-foreground">Add another skill to switch between them.</p>
        )}
      </section>

      <MasterSubjectFormDialog
        open={creating}
        onOpenChange={setCreating}
        onSaved={() => {
          setCreating(false);
          router.refresh();
        }}
      />
      <MasterSubjectFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        subject={editing}
        onSaved={() => {
          setEditing(null);
          router.refresh();
        }}
      />

      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {removing?.name}?</DialogTitle>
            <DialogDescription>
              The skill goes from your list. Its saved notes, tasks and tools are kept, but they stop showing under any skill.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" className={ROW_BUTTON} onClick={() => setRemoving(null)}>
              Keep it
            </Button>
            <Button variant="destructive" className={ROW_BUTTON} disabled={pending} onClick={() => removing && remove(removing)}>
              Delete {removing?.name}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
