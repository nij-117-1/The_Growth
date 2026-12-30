"use client";

/** The newest saved feedback, shown first so the next practice is one tap away. */
import { Button } from "@/components/ui/button";
import type { ResumeTarget } from "../lib/resume";
import type { SavedFeedback } from "../types";

interface ResumeCardProps {
  item: SavedFeedback;
  /** Null when the scenario is no longer in the list, or it was an own situation. */
  target: ResumeTarget | null;
  onPractise: (target: ResumeTarget, note: string) => void;
}

export function ResumeCard({ item, target, onPractise }: ResumeCardProps) {
  return (
    <section aria-labelledby="resume-heading" className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          Where you left off · {item.createdAt.slice(0, 10)} · AI feedback, can be wrong
        </p>
        <h2 id="resume-heading" className="font-semibold break-words">{item.title}</h2>
      </div>
      <p className="text-sm break-words">
        <span className="font-medium">One thing to change: </span>
        {item.changeOne}
      </p>
      {target ? (
        <Button type="button" className="h-11 w-full sm:w-auto" onClick={() => onPractise(target, item.changeOne)}>
          Practise this again
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">This moment is no longer in the list. Pick another one below.</p>
      )}
    </section>
  );
}
