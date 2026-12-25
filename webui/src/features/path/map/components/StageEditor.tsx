/** Edit, add, remove and reorder stages and checkpoints. Nothing is stored until "Save changes". */
"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LIMITS, type Stage } from "../../types";
import { moveItem } from "../lib/stages";
import { TwoTapButton } from "./TwoTapButton";

const newId = () => `n${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

function Move({ name, index, count, onMove }: { name: string; index: number; count: number; onMove: (step: -1 | 1) => void }) {
  return (
    <>
      <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" disabled={index === 0} aria-label={`Move ${name} up`} onClick={() => onMove(-1)}>
        <ArrowUp aria-hidden />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" disabled={index === count - 1} aria-label={`Move ${name} down`} onClick={() => onMove(1)}>
        <ArrowDown aria-hidden />
      </Button>
    </>
  );
}

export function StageEditor({
  initial,
  pending,
  error,
  onSave,
  onCancel,
}: {
  initial: Stage[];
  pending: boolean;
  error: string;
  onSave: (stages: Stage[]) => void;
  onCancel: () => void;
}) {
  const [stages, setStages] = useState(initial);
  const [invalid, setInvalid] = useState(false);

  const update = (id: string, patch: (stage: Stage) => Stage) =>
    setStages((list) => list.map((stage) => (stage.id === id ? patch(stage) : stage)));

  const message = error || (invalid && stages.some((stage) => !stage.title.trim()) ? "Every stage needs a name." : "");

  function save() {
    // Blank new checkpoint rows are dropped; a stage without a name must be fixed by hand.
    const next = stages.map((stage) => ({ ...stage, checkpoints: stage.checkpoints.filter((item) => item.text.trim()) }));
    if (next.some((stage) => !stage.title.trim())) return setInvalid(true);
    onSave(next);
  }

  return (
    <div className="space-y-3">
      <fieldset disabled={pending} className="space-y-3">
        <legend className="sr-only">Edit stages</legend>
        {stages.map((stage, index) => {
          const name = stage.title.trim() || `stage ${index + 1}`;
          const bad = invalid && !stage.title.trim();
          return (
            <div key={stage.id} className="space-y-3 rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="text-sm font-semibold">Stage {index + 1}</p>
                <div className="flex flex-wrap items-center gap-1">
                  <Move name={name} index={index} count={stages.length} onMove={(step) => setStages((list) => moveItem(list, index, step))} />
                  <TwoTapButton
                    size="icon"
                    className="min-w-11 md:min-w-8"
                    aria-label={`Remove ${name}`}
                    confirmLabel={`Tap again to remove “${name}”`}
                    onConfirm={() => setStages((list) => list.filter((item) => item.id !== stage.id))}
                  >
                    <Trash2 aria-hidden />
                  </TwoTapButton>
                </div>
              </div>
              <Input
                aria-label={`Name of stage ${index + 1}`}
                value={stage.title}
                maxLength={LIMITS.title}
                aria-invalid={bad || undefined}
                onChange={(event) => update(stage.id, (item) => ({ ...item, title: event.target.value }))}
              />
              {bad && <p className="text-sm text-destructive">Give this stage a name.</p>}
              <Textarea
                aria-label={`About ${name}`}
                value={stage.summary}
                maxLength={LIMITS.text}
                rows={2}
                onChange={(event) => update(stage.id, (item) => ({ ...item, summary: event.target.value }))}
              />
              <ul className="space-y-2">
                {stage.checkpoints.map((point, at) => {
                  const label = point.text.trim() || `checkpoint ${at + 1}`;
                  const setPoints = (change: (list: Stage["checkpoints"]) => Stage["checkpoints"]) =>
                    update(stage.id, (item) => ({ ...item, checkpoints: change(item.checkpoints) }));
                  return (
                    <li key={point.id} className="flex flex-wrap items-center gap-1">
                      <Input
                        className="min-w-48 flex-1"
                        aria-label={`Checkpoint ${at + 1} of ${name}`}
                        value={point.text}
                        maxLength={300}
                        onChange={(event) =>
                          setPoints((list) => list.map((item) => (item.id === point.id ? { ...item, text: event.target.value } : item)))
                        }
                      />
                      <Move name={label} index={at} count={stage.checkpoints.length} onMove={(step) => setPoints((list) => moveItem(list, at, step))} />
                      <TwoTapButton
                        size="icon"
                        className="min-w-11 md:min-w-8"
                        aria-label={`Remove ${label}`}
                        confirmLabel={`Tap again to remove “${label.slice(0, 60)}”`}
                        onConfirm={() => setPoints((list) => list.filter((item) => item.id !== point.id))}
                      >
                        <Trash2 aria-hidden />
                      </TwoTapButton>
                    </li>
                  );
                })}
              </ul>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 md:min-h-8"
                disabled={stage.checkpoints.length >= LIMITS.checkpoints}
                onClick={() =>
                  update(stage.id, (item) => ({ ...item, checkpoints: [...item.checkpoints, { id: newId(), text: "", done: false }] }))
                }
              >
                <Plus aria-hidden /> Add checkpoint
              </Button>
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={stages.length >= LIMITS.stages}
          onClick={() => setStages((list) => [...list, { id: newId(), title: "", summary: "", checkpoints: [] }])}
        >
          <Plus aria-hidden /> Add stage
        </Button>
      </fieldset>

      <div className="sticky bottom-0 space-y-2 border-t bg-background py-3">
        {message && (
          <p role="alert" className="text-sm text-destructive">
            {message}
          </p>
        )}
        <div className="flex gap-2">
          <Button type="button" className="min-h-11" disabled={pending} onClick={save}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
          <Button type="button" variant="ghost" className="min-h-11" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
