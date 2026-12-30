// src/features/learning/one-percent/components/PathGuide.tsx
/**
 * Shown to a learner with no paths yet: the four steps a path takes, and one short example.
 * The example is fixed text, labelled as an example, so nobody mistakes it for their own plan.
 */
const STEPS = [
  { title: "Answer four questions", text: "Your goal, where you are now, the hours you can give, and anything to work around." },
  { title: "Talk with the coach", text: "It asks a few follow-up questions about your field and your week." },
  { title: "Get your plan", text: "A 4-week plan, the few skills that matter most, and five questions to check where you are." },
  { title: "Do one action a day", text: "A 20 to 30 minute action for today. Tick it off, and change the plan as you learn." },
];

export function PathGuide() {
  return (
    <section aria-labelledby="op-guide" className="space-y-4">
      <h2 id="op-guide" className="text-lg font-semibold">
        How a path works
      </h2>
      <ol className="space-y-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
            >
              {index + 1}
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">{step.title}</p>
              <p className="text-sm text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Example from a public speaking path. Not a real plan.
        </p>
        <p className="text-sm">
          <span className="font-medium">Daily action (20 to 30 minutes):</span> give a two-minute talk on one thing from
          your week, record it on your phone, then note the one moment you lost the room.
        </p>
        <p className="text-sm">
          <span className="font-medium">Week 1:</span> learn the three points you will always make, and say them aloud
          without notes.
        </p>
        <p className="text-xs text-muted-foreground">
          Your plan is AI-generated from your own answers. Check advice that affects your health or money.
        </p>
      </div>
    </section>
  );
}
