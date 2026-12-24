/** The three ways to look at a story besides reading it: crux sheet, connections and recall. */
"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatInterval, previewIntervals, GRADES, type Grade } from "@/features/learning/memory-revision/lib/scheduler";
import { cast, entityKey } from "../lib/ledger";
import type { StoryThread } from "../types";

export function CruxPanel({ thread }: { thread: StoryThread }) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        The plain facts, without the story. New chapters add to this list and never rewrite it.
      </p>
      {thread.chapters.map((chapter, index) => (
        <section key={chapter.id} className="space-y-2">
          <h3 className="font-semibold">{index + 1}. {chapter.topic}</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {chapter.facts.map((fact, i) => (
              <li key={i}>
                {fact.fact}
                {!fact.inStory && (
                  <span className="ml-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <AlertTriangle className="size-3" aria-hidden /> not clearly told in the story
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="space-y-2">
        <h3 className="font-semibold">Cast: who stands for what</h3>
        <dl className="grid gap-2 sm:grid-cols-2">
          {cast(thread.chapters).map((entity) => (
            <div key={entity.name} className="rounded-lg border border-border p-3 text-sm">
              <dt className="font-medium">{entity.persona} = {entity.name}</dt>
              <dd className="text-muted-foreground">{entity.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

export function DotsPanel({ thread }: { thread: StoryThread }) {
  const [focus, setFocus] = useState<string | null>(null);
  const entities = cast(thread.chapters);
  const introducedIn = new Map(thread.chapters.flatMap((c, i) => c.entities.map((e) => [entityKey(e.name), i + 1] as const)));
  const links = thread.chapters
    .flatMap((c, i) => c.links.map((link) => ({ ...link, chapter: i + 1 })))
    .filter((l) => !focus || l.from === focus || l.to === focus);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show connections of one term">
        {entities.map((e) => (
          <Button key={e.name} type="button" size="sm" className="h-11 sm:h-11 md:h-8 max-md:h-auto max-md:min-h-11 max-md:max-w-full max-md:whitespace-normal" variant={focus === e.name ? "default" : "outline"} aria-pressed={focus === e.name} onClick={() => setFocus(focus === e.name ? null : e.name)}>
            {e.name}
          </Button>
        ))}
      </div>
      {links.length === 0 ? (
        <p className="text-sm text-muted-foreground">No connections to show.</p>
      ) : (
        <ul className="space-y-2">
          {links.map((link, i) => {
            const bridges = introducedIn.get(entityKey(link.from)) !== introducedIn.get(entityKey(link.to));
            return (
              <li key={i} className="rounded-lg border border-border p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{link.from}</strong>
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                  <span>{link.relation}</span>
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                  <strong>{link.to}</strong>
                  <Badge variant={bridges ? "default" : "secondary"} className="ml-auto">
                    {bridges ? "Joins chapters" : `Chapter ${link.chapter}`}
                  </Badge>
                </div>
                {link.why && <p className="mt-1 text-muted-foreground">{link.why}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const GRADE_LABEL: Record<Grade, string> = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };

export function RecallPanel({ thread, asOf, busy, onGrade }: { thread: StoryThread; asOf: number; busy: boolean; onGrade: (grade: Grade) => void }) {
  const items = [
    ...thread.chapters.flatMap((c) => c.questions),
    ...thread.chapters.flatMap((c) => c.links.map((l) => ({ question: `Connect the dots: ${l.from} ${l.relation} …?`, answer: `${l.to}. ${l.why}` }))),
  ];
  const preview = previewIntervals({ ...thread.sched, dueAt: thread.dueAt }, new Date(asOf));
  const due = Date.parse(thread.dueAt) <= asOf;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        First retell the story in your head. Then answer each question before you open it.
      </p>
      <ol className="space-y-2">
        {items.map((item, i) => (
          <li key={`${thread.lastReviewedAt}-${i}`}>
            <details className="rounded-lg border border-border px-3">
              <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">{item.question}</summary>
              <p className="pb-3 text-sm text-muted-foreground">{item.answer}</p>
            </details>
          </li>
        ))}
      </ol>
      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-medium">How well did you remember it?</p>
        <p className="text-xs text-muted-foreground">
          {due
            ? "This story is due for review."
            : `Next review in ${formatInterval((Date.parse(thread.dueAt) - asOf) / 86_400_000)}. Practising early only moves it if you choose Again.`}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GRADES.map((grade) => (
            <Button key={grade} type="button" variant="outline" className="h-12 flex-col gap-0" disabled={busy} onClick={() => onGrade(grade)}>
              <span>{GRADE_LABEL[grade]}</span>
              {!preview[grade].unchanged && <span className="text-xs text-muted-foreground">{formatInterval(preview[grade].state.intervalDays)}</span>}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
