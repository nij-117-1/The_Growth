/** Today's plan: intro, warm-up, round blocks, cool-down. */
import { planMinutes } from "../lib/plan";
import type { SessionPlan } from "../types";

function Steps({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function SessionPlanView({ plan }: { plan: SessionPlan }) {
  return (
    <article className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Today&apos;s session · about {planMinutes(plan)} min</h2>
          <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">{plan.source === "ai" ? "AI-generated" : "Basic plan"}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          {plan.source === "ai" ? "Written by AI, so it can be wrong. Skip anything that does not feel right." : "The AI was unavailable, so this plan was built from fixed rules."}
          {plan.pain === "mild" ? ` Planned around mild pain${plan.painWhere ? ` (${plan.painWhere})` : ""}. Stop if it gets worse.` : ""}
        </p>
        <p className="text-sm">{plan.intro}</p>
      </header>

      <Steps title="Warm-up" items={plan.warmup} />

      <ol className="space-y-3">
        {plan.blocks.map((block, i) => (
          <li key={`${block.techniqueId}-${i}`} className="rounded-xl border border-border p-3">
            <h3 className="font-semibold">
              {i + 1}. {block.title}
            </h3>
            <p className="text-sm font-medium tabular-nums text-muted-foreground">
              {block.rounds} {block.rounds === 1 ? "round" : "rounds"} · {block.workSec} s work · {block.restSec} s rest
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {block.instructions.map((line, j) => (
                <li key={j}>{line}</li>
              ))}
            </ul>
            <p className="mt-2 text-sm">
              <span className="font-medium">Check yourself: </span>
              {block.selfCheck}
            </p>
          </li>
        ))}
      </ol>

      <Steps title="Cool-down" items={plan.cooldown} />
    </article>
  );
}
