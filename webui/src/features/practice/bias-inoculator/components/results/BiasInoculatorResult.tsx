// src/features/practice/bias-inoculator/components/results/BiasInoculatorResult.tsx
/**
 * The reveal: your answer beside the trap, the rational path, your own verdict, then the next step.
 * Also the chip used by the radio groups of the trainer.
 */
"use client";

import type { ComponentProps, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { biasLabel, surenessLabel, type BiasRound } from "../../lib/record";
import type { BiasResponse, TargetBias } from "../../types";

/** A native radio drawn as a pill, so arrow keys and screen readers work as usual. */
export function Chip({ label, ...props }: { label: string } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border bg-background px-4 text-sm has-checked:border-primary has-checked:bg-primary/10 has-checked:font-semibold has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:ring-3 has-focus-visible:ring-ring lg:min-h-9">
      <input type="radio" className="peer sr-only" {...props} />
      <span aria-hidden className="mr-1.5 hidden peer-checked:inline">✓</span>
      {label}
    </label>
  );
}

type Shown = BiasResponse &
  Partial<Pick<BiasRound, "source" | "answer" | "sure" | "guess" | "caught">>;

interface RevealedRoundProps {
  round: Shown | BiasRound;
  saving: boolean;
  disabled?: boolean;
  /** Progress or error of the next run, shown beside the button that started it. */
  status?: ReactNode;
  nextLabel: string;
  onJudge: (caught: boolean) => void;
  onNext: () => void;
  onChange?: () => void;
  onRetrySave?: () => void;
}

export function RevealedRound({ round, saving, disabled, status, nextLabel, onJudge, onNext, onChange, onRetrySave }: RevealedRoundProps) {
  const bias: TargetBias = round.target_bias;
  const name = biasLabel[bias];
  const answer = round.answer ?? "";
  const getText = () =>
    [
      `# Bias scenario: ${name}`,
      `## Scenario setup\n${round.scenario_setup}`,
      ...(answer ? [`## Your gut answer\n${answer}`] : []),
      `## The intuitive trap\n${round.intuitive_trap}`,
      `## Rational analysis\n${round.rational_analysis}`,
      `## Real-world application\n${round.real_world_application}`,
    ].join("\n\n");

  return (
    <article aria-labelledby="bias-reveal" className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <header className="space-y-1">
        <p className="text-xs text-muted-foreground">
          {round.source === "example" ? "Written example" : "AI-generated, so check the reasoning."}
        </p>
        <h2 id="bias-reveal" className="text-xl font-bold">The bias: {name}</h2>
        {round.guess && (
          <p className="text-sm">
            {round.guess === bias ? "You named it correctly." : `You guessed ${biasLabel[round.guess]}.`}
          </p>
        )}
      </header>

      <Disclosure title="The situation">
        <MarkdownContent content={round.scenario_setup} listen={false} size="compact" className="max-w-[70ch] text-sm" />
      </Disclosure>

      <div className={cn("grid gap-3", answer && "md:grid-cols-2")}>
        {answer && (
          <section className="rounded-xl border border-border p-3">
            <h3 className="text-sm font-semibold">
              Your answer
              {round.sure && <span className="font-normal text-muted-foreground"> · {surenessLabel[round.sure]}</span>}
            </h3>
            <p className="mt-1 text-sm break-words whitespace-pre-wrap">{answer}</p>
          </section>
        )}
        <section className="rounded-xl border border-primary/40 bg-primary/5 p-3">
          <h3 className="text-sm font-semibold">The pull of the trap</h3>
          <MarkdownContent content={round.intuitive_trap} listen={false} size="compact" className="mt-1 text-sm" />
        </section>
      </div>

      <section className="max-w-[75ch] space-y-1.5">
        <h3 className="text-sm font-semibold">The rational path</h3>
        <MarkdownContent content={round.rational_analysis} size="compact" className="text-sm" />
      </section>
      <section className="max-w-[75ch] space-y-1.5">
        <h3 className="text-sm font-semibold">Use it next time</h3>
        <MarkdownContent content={round.real_world_application} listen={false} size="compact" className="text-sm" />
      </section>

      {answer && (
        <div role="group" aria-labelledby="bias-verdict" className="space-y-2 border-t border-border pt-4">
          <p id="bias-verdict" className="text-sm font-semibold">Did the trap pull your answer?</p>
          <div className="flex flex-wrap gap-2">
            {[
              { caught: true, label: "Yes, it got me" },
              { caught: false, label: "No, I saw through it" },
            ].map((option) => (
              <Button
                key={option.label}
                type="button"
                variant={round.caught === option.caught ? "default" : "outline"}
                aria-pressed={round.caught === option.caught}
                disabled={saving}
                className="h-11 lg:h-9"
                onClick={() => onJudge(option.caught)}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <p role="status" className="text-xs text-muted-foreground">
            {saving ? "Saving…" : typeof round.caught === "boolean" && !onRetrySave ? "Added to your record." : ""}
          </p>
          {onRetrySave && (
            <Button type="button" variant="outline" className="h-11 lg:h-9" onClick={onRetrySave}>
              Try saving again
            </Button>
          )}
        </div>
      )}

      {status}

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button type="button" className="h-11 gap-2 lg:h-9" disabled={disabled} onClick={onNext}>
          {nextLabel}
          <ArrowRight className="size-4" aria-hidden />
        </Button>
        {onChange && (
          <Button type="button" variant="ghost" className="h-11 lg:h-9" disabled={disabled} onClick={onChange}>
            Change field or bias
          </Button>
        )}
        <ResultActions filename={`bias-${name}`} getText={getText} disabled={disabled} />
      </div>
    </article>
  );
}
