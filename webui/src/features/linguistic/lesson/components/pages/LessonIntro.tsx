/** Desktop empty state: what a lesson is, with a short sample of one step. */
import { GraduationCap } from "lucide-react";

const STEPS = [
  ["The tutor explains one small point", "“To ask for something politely, add please…”"],
  ["You answer a quick check question", "“How would you ask for a coffee?”"],
  ["You get corrections, then the next step", "“Almost. The word order is…”"],
] as const;

export function LessonIntro() {
  return (
    <div className="space-y-4 rounded-xl border border-dashed border-border p-6">
      <div className="flex items-center gap-2">
        <GraduationCap className="size-5 text-muted-foreground" aria-hidden />
        <h2 className="text-sm font-semibold">How a lesson works</h2>
      </div>
      <ol className="space-y-3">
        {STEPS.map(([title, example], index) => (
          <li key={title} className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
              {index + 1}
            </span>
            <div className="text-sm">
              <p className="font-medium">{title}</p>
              <p className="text-muted-foreground">{example}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">
        New words are collected as you go, so you can listen to them and test yourself. Choose a topic and press Start
        lesson.
      </p>
    </div>
  );
}
