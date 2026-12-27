"use client";

/** The field as a map of topics and how far each one is proven. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addTopicAction, draftTopicsAction, removeTopicAction, startExamAction } from "../actions";
import { isDue } from "../lib/mastery";
import { LIMITS, MAX_LEVEL, PROOF_LEVELS, type Field } from "../types";
import { ConfirmButton } from "./ConfirmButton";
import type { Run } from "./MasteryApp";

export function Territory({ field, today, run, busy, onExam }: { field: Field; today: string; run: Run; busy: boolean; onExam: () => void }) {
  const [title, setTitle] = useState("");
  const levels = field.topics.reduce((sum, topic) => sum + topic.level, 0);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {field.topics.length
          ? `${levels} of ${field.topics.length * MAX_LEVEL} levels proven. Levels: ${PROOF_LEVELS.map((item) => item.name).join(" → ")}.`
          : "No topics yet. Draft a list, then remove what does not belong and add what is missing."}
      </p>

      {field.exam && <p className="text-sm">An exam is open. Finish or leave it before you start another.</p>}

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {field.topics.map((topic) => (
          <li key={topic.id} className="flex flex-col gap-2 rounded-xl border bg-card p-3">
            <p className="font-medium break-words">{topic.title}</p>
            <div className="flex gap-1" aria-hidden="true">
              {PROOF_LEVELS.map((item, index) => (
                <span key={item.name} className={`h-2 flex-1 rounded-full ${index < topic.level ? "bg-primary" : "bg-muted"}`} />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {topic.level ? `Proven to ${PROOF_LEVELS[topic.level - 1].name}` : "Not proven yet"}
              {isDue(topic, today) ? " · due for a check" : topic.pendingDay ? (topic.pendingDay < today ? " · ready for the second pass" : " · pass again another day") : ""}
            </p>
            <div className="mt-auto flex flex-wrap justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={busy || (field.exam !== null && field.exam.topicId !== topic.id)}
                onClick={() => (field.exam ? onExam() : run("Writing your question…", () => startExamAction(field.id, topic.id), onExam))}
              >
                {field.exam?.topicId === topic.id ? "Resume" : "Examine"}
              </Button>
              <ConfirmButton label="Remove" confirm="Tap again: removes it and its mistakes" disabled={busy} onConfirm={() => run("Removing…", () => removeTopicAction(field.id, topic.id))} />
            </div>
          </li>
        ))}
      </ul>

      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim()) run("Adding…", () => addTopicAction(field.id, title), () => setTitle(""));
        }}
      >
        <Input aria-label="New topic" value={title} maxLength={LIMITS.title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Offer and acceptance" className="h-11 text-base sm:max-w-sm" />
        <Button type="submit" variant="outline" className="h-11" disabled={busy || !title.trim()}>Add topic</Button>
        <Button type="button" className="h-11" disabled={busy || field.topics.length >= LIMITS.topics} onClick={() => run("Drafting topics…", () => draftTopicsAction(field.id))}>
          {field.topics.length ? "Suggest more topics" : "Draft my topics"}
        </Button>
      </form>
    </div>
  );
}
