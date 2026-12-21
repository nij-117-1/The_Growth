"use client";

// src/features/master-subject/components/master-subject-picker.tsx
/**
 * The Learning page gate. Lists the learner's master subjects, lets them add, edit, and remove
 * them, and selects one. Selecting a subject makes it the active one and opens the dashboard.
 */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { deleteMasterSubject, selectMasterSubject } from "../actions/master-subjects";
import { useMasterSubjects } from "../hooks/use-master-subjects";
import { notifyMasterSubjectChanged, MAX_MASTER_SUBJECTS, type MasterSubjectsState, type MasterSubjectView } from "../types";
import { KIND_INFO } from "./kind-info";
import { MasterSubjectFormDialog } from "./master-subject-form-dialog";

export function MasterSubjectPicker({ initial }: { initial?: MasterSubjectsState | null }) {
  const router = useRouter();
  const { state, loaded, reload } = useMasterSubjects(initial);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MasterSubjectView | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MasterSubjectView | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(subject: MasterSubjectView) {
    startTransition(async () => {
      const result = await selectMasterSubject(subject.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      notifyMasterSubjectChanged();
      router.push("/dashboard");
    });
  }

  function confirmDelete() {
    const target = pendingDelete;
    if (!target) return;
    startTransition(async () => {
      const result = await deleteMasterSubject(target.id);
      setPendingDelete(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Master subject removed.");
      notifyMasterSubjectChanged();
    });
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(subject: MasterSubjectView) {
    setEditing(subject);
    setFormOpen(true);
  }

  const subjects = state?.subjects ?? [];
  const canAdd = subjects.length < MAX_MASTER_SUBJECTS;

  return (
    <section aria-labelledby="master-subject-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="master-subject-heading" className="text-lg font-semibold">Choose a master subject</h2>
          <p className="text-sm text-muted-foreground">Pick the field you are studying now. You can switch it any time from the navbar.</p>
        </div>
        <Button onClick={openCreate} disabled={!canAdd || pending}>
          <Plus className="mr-1.5 size-4" aria-hidden="true" />
          Add subject
        </Button>
      </div>

      {!loaded ? (
        <p className="text-sm text-muted-foreground">Loading your subjects...</p>
      ) : subjects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <GraduationCap className="size-10 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">No master subjects yet</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Add the subject you are learning. Saved roadmaps, tasks, and topics are kept under it, and the AI uses it as background.
            </p>
            <Button onClick={openCreate}>
              <Plus className="mr-1.5 size-4" aria-hidden="true" />
              Add your first subject
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {subjects.map((subject) => {
            const isActive = subject.id === state?.activeId;
            return (
              <li key={subject.id}>
                <Card className={cn("h-full transition-colors", isActive && "border-primary/60 ring-1 ring-primary/30")}>
                  <CardContent className="flex h-full flex-col gap-3 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-semibold">{subject.name}</h3>
                          <Badge variant="outline">{KIND_INFO[subject.kind].label}</Badge>
                          {isActive && (
                            <Badge variant="secondary" className="gap-1">
                              <Check className="size-3" aria-hidden="true" />
                              In use
                            </Badge>
                          )}
                        </div>
                        {subject.description && (
                          <p className="line-clamp-3 text-sm text-muted-foreground">{subject.description}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-11 md:size-8"
                          aria-label={`Edit ${subject.name}`}
                          onClick={() => openEdit(subject)}
                          disabled={pending}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-11 md:size-8"
                          aria-label={`Remove ${subject.name}`}
                          onClick={() => setPendingDelete(subject)}
                          disabled={pending}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-auto">
                      <Button
                        className="h-11 w-full sm:w-auto md:h-8"
                        variant={isActive ? "outline" : "default"}
                        onClick={() => choose(subject)}
                        disabled={pending}
                      >
                        {isActive ? "Open dashboard" : "Select and continue"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <MasterSubjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        subject={editing}
        onSaved={() => {
          void reload();
          notifyMasterSubjectChanged();
        }}
      />

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove &ldquo;{pendingDelete?.name}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              Saved items tagged with this subject will no longer be shown. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
