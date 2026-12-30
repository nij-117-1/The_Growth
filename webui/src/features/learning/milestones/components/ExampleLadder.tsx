// src/features/learning/milestones/components/ExampleLadder.tsx
/** A fixed example ladder for the empty state, so a new learner sees what a milestone looks like. Static text, never saved. */

const STEPS = [
  { title: "Draw a head in proportion from three angles", evidence: "three drawings, photographed side by side" },
  { title: "Sketch a full figure in two minutes and keep the gesture", evidence: "timed sketches, with the time visible" },
  { title: "Draw a figure from memory with correct proportions", evidence: "your drawing next to a reference, with notes on what differs" },
] as const;

export function ExampleLadder() {
  return (
    <section aria-labelledby="example-ladder-heading" className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 id="example-ladder-heading" className="text-base font-semibold">What a ladder looks like</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          An example for figure drawing. It is not saved. Each step is something you can show, with evidence.
        </p>
      </div>
      <ol className="space-y-2">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3 rounded-md border border-border p-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium" aria-hidden>
              {index + 1}
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium break-words">{step.title}</p>
              <p className="text-xs text-muted-foreground break-words">Evidence: {step.evidence}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
