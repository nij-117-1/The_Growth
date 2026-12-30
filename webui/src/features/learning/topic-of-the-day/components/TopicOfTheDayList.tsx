"use client";
// src/features/learning/topic-of-the-day/components/TopicOfTheDayList.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: today's checklist leads and shows each topic's task under its title, with a seven-day strip and a streak count; the areas sit beside it on desktop and below it on phones.
/** Broader topics as cards. Each card opens its topics. Add, rename, and delete sit beside it. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { addBroadTopicAction, deleteBroadTopicAction, renameBroadTopicAction } from "../actions";
import { TOPIC_OF_THE_DAY_LIMITS } from "../options";
import { countDone, topicsFor } from "../lib/library";
import type { BroadTopic, TopicLibrary } from "../types";
import { useScopedLibrary } from "../hooks/useScopedLibrary";
import { EmptyState } from "./EmptyState";
import { TodayPanel } from "./TodayPanel";

export function TopicOfTheDayList({
  initialLibrary,
  today,
  initialName = "",
}: {
  initialLibrary: TopicLibrary;
  today: string;
  /** A topic passed by another tool. It opens the add dialog with the name filled in. */
  initialName?: string;
}) {
  const router = useRouter();
  const { library, setLibrary, activeId, loaded } = useScopedLibrary(initialLibrary);
  const [pending, startTransition] = useTransition();
  const suggested = initialName.trim().slice(0, TOPIC_OF_THE_DAY_LIMITS.broadTopic);
  const [formOpen, setFormOpen] = useState(
    () => suggested !== "" && !initialLibrary.broadTopics.some((item) => item.name.toLowerCase() === suggested.toLowerCase()),
  );
  const [editing, setEditing] = useState<BroadTopic | null>(null);
  const [name, setName] = useState(suggested);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BroadTopic | null>(null);

  if (loaded && !activeId) {
    return <EmptyState title="No master subject chosen" hint="Choose a master subject on the Learn page." />;
  }

  function openNew() {
    setEditing(null);
    setName("");
    setError(null);
    setFormOpen(true);
  }

  function openEdit(broad: BroadTopic) {
    setEditing(broad);
    setName(broad.name);
    setError(null);
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await (editing ? renameBroadTopicAction(editing.id, name) : addBroadTopicAction(name)).catch(() => null);
      if (!result?.ok) {
        setError(result?.error ?? "Could not reach the server. Try again.");
        return;
      }
      setLibrary(result.data);
      setFormOpen(false);
      if (suggested) router.replace("/learn/topic-of-the-day", { scroll: false });
      toast.success(editing ? "Broader topic renamed." : "Broader topic added.");
    });
  }

  function confirmDelete() {
    const target = pendingDelete;
    if (!target) return;
    startTransition(async () => {
      const result = await deleteBroadTopicAction(target.id).catch(() => null);
      setPendingDelete(null);
      if (!result?.ok) {
        toast.error(result?.error ?? "Could not reach the server. Try again.");
        return;
      }
      setLibrary(result.data);
      toast.success(`Deleted broader topic ${target.name}.`);
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start">
        <TodayPanel library={library} today={today} onChanged={setLibrary} />

        <section aria-labelledby="areas-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="areas-heading" className="text-base font-semibold">
              Your areas
            </h2>
            {library.broadTopics.length > 0 ? (
              <Button className="h-11 sm:h-11 md:h-8" onClick={openNew}>
                <Plus className="size-4" />
                Add broader topic
              </Button>
            ) : null}
          </div>

          {library.broadTopics.length === 0 ? (
            <EmptyState
              title="No broader topics yet"
              hint="Add a broad area you study, such as Biology."
              action={
                <Button className="h-11 sm:h-11 md:h-8" onClick={openNew}>
                  <Plus className="size-4" />
                  Add broader topic
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {library.broadTopics.map((broad) => {
                const topics = topicsFor(library, broad.id);
                const count = topics.length;
                const done = countDone(topics);
                return (
                  <li key={broad.id}>
                    <Card className="flex-row items-center gap-2 p-2 pl-4">
                      <Link
                        href={`/learn/topic-of-the-day/${broad.id}`}
                        aria-label={`Open ${broad.name}`}
                        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg py-2 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="line-clamp-2 font-semibold">{broad.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {count === 1 ? "1 topic" : `${count} topics`}
                            {count > 0 ? ` · ${done} done` : ""}
                          </p>
                          {count > 0 ? (
                            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((done / count) * 100)}%` }} />
                            </div>
                          ) : null}
                        </div>
                        <ChevronRight className="size-5 text-muted-foreground" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 md:size-8"
                        aria-label={`Edit broader topic ${broad.name}`}
                        onClick={() => openEdit(broad)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="ml-2 size-11 md:size-8"
                        aria-label={`Delete broader topic ${broad.name}`}
                        onClick={() => setPendingDelete(broad)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <form onSubmit={save} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit broader topic" : "New broader topic"}</DialogTitle>
              <DialogDescription>
                {editing ? "Rename this area." : "Focused topics are added inside it."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="broad-name">Broader topic</Label>
              <VoiceInput
                id="broad-name"
                className="h-11 sm:h-11 md:h-8"
                value={name}
                placeholder="e.g. Biology, Machine learning, Personal finance"
                maxLength={TOPIC_OF_THE_DAY_LIMITS.broadTopic}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "broad-name-error" : undefined}
                disabled={pending}
                onChange={(event) => {
                  setName(event.target.value);
                  setError(null);
                }}
              />
              {error ? (
                <p id="broad-name-error" role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="submit" className="h-11 sm:h-11 md:h-8" disabled={pending}>
                {pending ? "Saving…" : "Save broader topic"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this broader topic?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete ? `"${pendingDelete.name}" and every topic saved under it will be removed.` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={pending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 max-md:h-11">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
