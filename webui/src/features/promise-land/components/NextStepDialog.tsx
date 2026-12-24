/** Turns a goal or promise into a task for today: the next concrete step towards it. */
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useTaskStore } from "@/features/tools/tasks/context/tasks-store-context";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { createTask } from "@/features/tools/tasks/lib/tasks";
import { VoiceInput } from "@/features/voice";
import { KIND_LABELS } from "../lib/promises";
import type { PromiseItem } from "../types";

/** Mounted only while open, so each item starts with its own text. */
export function NextStepDialog({ item, onClose }: { item: PromiseItem; onClose: () => void }) {
  const store = useTaskStore();
  const router = useRouter();
  const [title, setTitle] = useState(item.text.slice(0, 200));
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError("Write the step you will take.");
      document.getElementById("next-step")?.focus();
      return;
    }
    const task = createTask({ title, dueDate: dateKey(new Date()), priority: 4 });
    store.addTask({ ...task, notes: `Next step for this ${KIND_LABELS[item.kind].toLowerCase()}: ${item.text}` });
    toast.success(`Added “${task.title}” to Today`, {
      duration: 8000,
      action: { label: "Open", onClick: () => router.push(`/tasks?view=today&task=${encodeURIComponent(task.id)}`) },
    });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Make a task</DialogTitle>
          <DialogDescription className="break-words">A small step you can do today towards “{item.text}”.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="next-step">Next step</Label>
            <VoiceInput
              id="next-step"
              value={title}
              maxLength={200}
              autoFocus
              onFocus={(event) => event.currentTarget.select()}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "next-step-error" : undefined}
              onChange={(event) => {
                setTitle(event.target.value);
                setError(null);
              }}
            />
            {error ? (
              <p id="next-step-error" role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>
          {store.loadError ? (
            <p role="alert" className="text-sm text-destructive">
              Your tasks could not be loaded.{" "}
              <button type="button" className="underline underline-offset-4" onClick={store.retry}>
                Try again
              </button>
            </p>
          ) : null}
          <Button type="submit" className="h-11 w-full md:h-9" disabled={!store.loaded}>
            {store.loaded || store.loadError ? "Add to Today" : "Loading tasks…"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
