"use client";

// src/features/master-subject/components/skill-manager.tsx
/**
 * The one place to manage every skill (master subject): add, edit, use, and delete. The server
 * page passes in the list; every change calls the existing master-subject actions, then
 * refreshes the page so the list and the navbar agree.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteMasterSubject, selectMasterSubject } from "../actions/master-subjects";
import { KIND_INFO } from "./kind-info";
import { MasterSubjectFormDialog } from "./master-subject-form-dialog";
import { MAX_MASTER_SUBJECTS, type MasterSubjectView, type MasterSubjectsState } from "../types";

const ROW_BUTTON = "h-11 md:h-8";

export function SkillManager({ state }: { state: MasterSubjectsState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<MasterSubjectView | null>(null);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<MasterSubjectView | null>(null);
  const atLimit = state.subjects.length >= MAX_MASTER_SUBJECTS;

  function use(subject: MasterSubjectView) {
    startTransition(async () => {
      const result = await selectMasterSubject(subject.id);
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
    <section aria-labelledby="skill-manager-list" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="skill-manager-list" className="text-sm font-medium text-muted-foreground">
          {state.subjects.length} {state.subjects.length === 1 ? "skill" : "skills"}
        </h2>
        <Button className={ROW_BUTTON} onClick={() => setCreating(true)} disabled={atLimit}>
          <Plus className="size-4" aria-hidden="true" /> New skill
        </Button>
      </div>

      {state.subjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-6 text-center">
          <p className="font-medium">No skills yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            A skill is the broad field you are learning, such as Spanish or Machine Learning. Add one to start.
          </p>
          <Button className={`mt-4 ${ROW_BUTTON}`} onClick={() => setCreating(true)}>
            <Plus className="size-4" aria-hidden="true" /> Add your first skill
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2" aria-label="Your skills">
          {state.subjects.map((subject) => {
            const active = subject.id === state.activeId;
            return (
              <li key={subject.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="break-words text-base font-semibold">{subject.name}</h3>
                    <p className="text-xs text-muted-foreground">{KIND_INFO[subject.kind].label}</p>
                  </div>
                  {active && <Badge className="shrink-0">In use</Badge>}
                </div>
                {subject.description && <p className="line-clamp-3 break-words text-sm text-muted-foreground">{subject.description}</p>}
                {subject.profile.goal && (
                  <p className="break-words text-sm">
                    <span className="text-muted-foreground">Goal: </span>
                    {subject.profile.goal}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                  {!active && (
                    <Button variant="outline" className={ROW_BUTTON} disabled={pending} onClick={() => use(subject)}>
                      Use this skill
                    </Button>
                  )}
                  {active && (
                    <Button variant="outline" className={ROW_BUTTON} asChild>
                      <Link href={`/dashboard/skills/${subject.id}`}>Open this skill</Link>
                    </Button>
                  )}
                  <Button variant="ghost" className={ROW_BUTTON} asChild>
                    <Link href="/learn/knowledge-map">
                      <Layers className="size-4" aria-hidden="true" /> Maps and trees
                    </Link>
                  </Button>
                  <Button variant="ghost" className={ROW_BUTTON} onClick={() => setEditing(subject)} aria-label={`Edit ${subject.name}`}>
                    <Pencil className="size-4" aria-hidden="true" /> Edit
                  </Button>
                  <Button variant="ghost" className={`${ROW_BUTTON} text-destructive hover:text-destructive`} onClick={() => setRemoving(subject)} aria-label={`Delete ${subject.name}`}>
                    <Trash2 className="size-4" aria-hidden="true" /> Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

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
    </section>
  );
}
