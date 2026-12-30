// Adopted design (design-lab, 2026-12-30). Differs on purpose: the claim and its verdict come first on phones,
// each verdict explains itself in place, a progress strip shows every claim, and a hand-written sample case
// starts without waiting for the AI. The stored game shape and the server action are unchanged.
/** Case File: read cluttered scraps, judge each claim, and pin the scraps that prove it. */
"use client";

import { useState, useTransition } from "react";
import { Loader2, Pin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";
import { newCaseAction } from "../actions";
import { grade, habit, type Outcome } from "../lib/grade";
import { SAMPLE_CASE } from "../lib/sample";
import { LEVELS, THEMES, VERDICTS, type CaseRequest, type DeductionCase, type Verdict } from "../types";

interface Game {
  data: DeductionCase;
  pick: Verdict | null;
  pins: number[];
  checked: boolean;
  /** One per finished claim. The current claim is outcomes.length, or one less once checked. */
  outcomes: Outcome[];
  /** Finished cases of this session, oldest first. Optional so games saved earlier still load. */
  past?: { title: string; clean: number; total: number }[];
  /** True for the hand-written sample. Optional so games saved earlier still load. */
  sample?: boolean;
}

const cleanCount = (outcomes: readonly Outcome[]) => outcomes.filter((o) => o === "clean").length;

const HEADLINES: Record<Outcome, string> = {
  clean: "Clean deduction.",
  "too-far": "You jumped too far.",
  "too-cautious": "You were too cautious.",
  "missing-proof": "Right verdict, but your proof is missing a key scrap.",
  "extra-pins": "Right verdict, though you pinned more than was needed.",
};

/** What each verdict means, shown beside the choice so nobody has to guess. */
const VERDICT_MEANING: Record<Verdict, string> = {
  Proven: "Nothing else explains the scraps.",
  Likely: "The best explanation, but another is still reasonable.",
  "Not shown": "The scraps do not support it, even if it is tempting.",
};

/** How long "New case" waits for a second tap before replacing an unfinished one. */
const CONFIRM_MS = 4000;

function Choice<T extends string>({ label, options, value, onChange, disabled }: {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option}
          type="button"
          variant={value === option ? "default" : "outline"}
          aria-pressed={value === option}
          disabled={disabled}
          className="min-h-11"
          onClick={() => onChange(option)}
        >
          {option}
        </Button>
      ))}
    </div>
  );
}

/** The three verdicts, each with its meaning in plain words under the label. */
function VerdictChoice({ value, disabled, onChange }: {
  value: Verdict | null;
  disabled: boolean;
  onChange: (value: Verdict) => void;
}) {
  return (
    <div role="group" aria-label="How sure can you be?" className="grid gap-2 sm:grid-cols-3">
      {VERDICTS.map((option) => {
        const selected = value === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={cn(
              "min-h-11 rounded-lg border bg-background p-3 text-left outline-none transition-colors",
              "focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
              selected ? "border-primary bg-primary/10" : "hover:bg-muted/50",
            )}
          >
            <span className="block text-sm font-semibold">{option}</span>
            <span className="block text-xs text-muted-foreground">{VERDICT_MEANING[option]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** One chip per claim: done, current or still to come. Shows progress without a bar. */
function ClaimStrip({ total, outcomes, at }: { total: number; outcomes: readonly Outcome[]; at: number }) {
  return (
    <ol aria-label="Claims in this case" className="flex flex-wrap gap-1.5">
      {Array.from({ length: total }, (_, i) => {
        const done = outcomes[i];
        const state = done ? (done === "clean" ? "Clean" : "Missed") : i === at ? "Current" : "To come";
        return (
          <li
            key={i}
            aria-current={i === at ? "step" : undefined}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs",
              done === "clean" && "border-primary bg-primary/10",
              done && done !== "clean" && "border-border bg-muted",
              i === at && "border-ring font-semibold",
            )}
          >
            {i + 1}. {state}
          </li>
        );
      })}
    </ol>
  );
}

export function CaseFilePage() {
  const { value: game, setValue: setGame, hydrated } = usePersistedState<Game | null>({
    key: "practice.deduction.game.v1",
    initialValue: null,
  });
  const [request, setRequest] = useState<CaseRequest>({ theme: "Everyday life", level: "Medium" });
  const [error, setError] = useState("");
  const [armed, setArmed] = useState(false);
  const [busy, startTransition] = useTransition();

  const total = game?.data.claims.length ?? 0;
  const at = game ? game.outcomes.length - (game.checked ? 1 : 0) : 0;
  const claim = game?.data.claims[at];
  const finished = !!game && game.outcomes.length === total;

  function startSample() {
    setError("");
    setArmed(false);
    setGame((current) => ({
      data: SAMPLE_CASE,
      pick: null,
      pins: [],
      checked: false,
      outcomes: [],
      past: current?.past ?? [],
      sample: true,
    }));
  }

  function newCase() {
    if (game && !finished && !armed) {
      setArmed(true);
      window.setTimeout(() => setArmed(false), CONFIRM_MS);
      return;
    }
    setArmed(false);
    setError("");
    startTransition(async () => {
      // Keeps the session from being switched while the case is being written.
      const done = trackSessionWork("practice.deduction");
      try {
        const result = await newCaseAction(request);
        if (!result.ok) setError(result.error);
        else
          setGame((current) => {
            const past = current?.past ?? [];
            const completed = current && current.outcomes.length === current.data.claims.length;
            return {
              data: result.data,
              pick: null,
              pins: [],
              checked: false,
              outcomes: [],
              past: completed
                ? [...past, { title: current.data.title, clean: cleanCount(current.outcomes), total: current.outcomes.length }]
                : past,
            };
          });
      } catch {
        setError("Could not reach the server. Try again.");
      } finally {
        done();
      }
    });
  }

  function togglePin(index: number) {
    if (!game || game.checked) return;
    const pins = game.pins.includes(index) ? game.pins.filter((i) => i !== index) : [...game.pins, index];
    setGame({ ...game, pins });
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Case File</h1>
        <p className="text-sm text-muted-foreground">
          Read the clutter, decide how sure the scraps let you be, and pin the ones that prove it.
        </p>
      </header>

      <div className="space-y-2 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Choice label="Theme" options={THEMES} value={request.theme} disabled={busy} onChange={(theme) => setRequest({ ...request, theme })} />
          <Choice label="Level" options={LEVELS} value={request.level} disabled={busy} onChange={(level) => setRequest({ ...request, level })} />
          <Button type="button" className="min-h-11" disabled={busy || !hydrated} onClick={newCase}>
            {busy ? <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
            {armed ? "Tap again to drop this case" : "New case"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          New case is written by AI and can contain mistakes. Only your theme and level are sent to the model.
        </p>
      </div>

      {busy && <p role="status" className="text-sm text-muted-foreground">Writing a case and checking that it is fair. This takes two steps.</p>}
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {!game && hydrated && !busy && (
        <section aria-labelledby="start-heading" className="space-y-3 rounded-xl border border-dashed bg-card p-4">
          <h2 id="start-heading" className="font-semibold">Start with the sample case</h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Read the scraps. Some are clutter.</li>
            <li>Choose how sure the scraps let you be about each claim.</li>
            <li>Pin only the scraps that prove it, then check.</li>
          </ol>
          <p className="text-sm">
            Example: a shop receipt lists cat litter. Does that prove the shopper owns a cat?
          </p>
          <Button type="button" className="min-h-11" onClick={startSample}>
            Try the sample case
          </Button>
          <p className="text-xs text-muted-foreground">The sample is written by hand, so no AI is used.</p>
        </section>
      )}

      {game && claim && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section aria-labelledby="scraps-heading" className="space-y-2 max-lg:order-2">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 id="scraps-heading" className="font-semibold">{game.data.title}</h2>
              {game.sample ? (
                <span className="text-xs text-muted-foreground">Sample case, written by hand. No AI used.</span>
              ) : (
                <span className="text-xs text-muted-foreground">AI-written case.</span>
              )}
            </div>
            <ul className="space-y-2">
              {game.data.scraps.map((scrap, i) => {
                const pinned = game.pins.includes(i);
                const key = game.checked && claim.proof.includes(i);
                return (
                  <li key={i}>
                    <button
                      type="button"
                      aria-pressed={pinned}
                      aria-disabled={game.checked}
                      onClick={() => togglePin(i)}
                      className={cn(
                        "min-h-11 w-full rounded-lg border bg-card p-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        pinned && "border-primary bg-primary/10",
                        key && "border-2 border-primary",
                      )}
                    >
                      <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {pinned && <Pin className="size-3" aria-hidden="true" />}
                        {scrap.source}
                        {key && <strong className="text-primary">Key evidence</strong>}
                      </span>
                      {scrap.text}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4 lg:sticky lg:top-24">
            <ClaimStrip total={total} outcomes={game.outcomes} at={at} />
            <p className="text-sm text-muted-foreground">Case {(game.past?.length ?? 0) + 1} · Claim {at + 1} of {total}</p>
            <h2 className="text-lg font-semibold">{claim.claim}</h2>
            <VerdictChoice value={game.pick} disabled={game.checked} onChange={(pick) => setGame({ ...game, pick })} />
            <p className="text-sm">
              {game.pins.length} scrap(s) pinned. {game.pins.length ? "Unpin any that do not prove the claim." : "Pin the scraps that prove it, if any do."}
            </p>

            <div role="status" className="space-y-1">
              {game.checked && (
                <>
                  <p className="font-semibold">{HEADLINES[game.outcomes[at]!]} The answer is “{claim.verdict}”.</p>
                  <p className="text-sm">{claim.why}</p>
                </>
              )}
              {finished && (
                <p className="rounded-lg border bg-muted/50 p-3 text-sm">
                  Clean deductions: {cleanCount(game.outcomes)} of {total}. {habit(game.outcomes)}
                </p>
              )}
            </div>

            {!game.checked ? (
              <>
                <Button
                  type="button"
                  className="min-h-11"
                  disabled={!game.pick}
                  aria-describedby={game.pick ? undefined : "check-hint"}
                  onClick={() => game.pick && setGame({ ...game, checked: true, outcomes: [...game.outcomes, grade(claim, game.pick, game.pins)] })}
                >
                  Check my deduction
                </Button>
                {!game.pick && (
                  <p id="check-hint" className="text-xs text-muted-foreground">Choose how sure you can be first.</p>
                )}
              </>
            ) : !finished ? (
              <Button type="button" className="min-h-11" onClick={() => setGame({ ...game, checked: false, pick: null, pins: [] })}>
                Next claim
              </Button>
            ) : (
              <Button type="button" className="min-h-11" disabled={busy || !hydrated} onClick={newCase}>
                Start another case
              </Button>
            )}
          </section>
        </div>
      )}

      {!!game?.past?.length && (
        <details className="rounded-xl border bg-card p-4">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">
            Earlier cases in this session ({game.past.length})
          </summary>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {game.past.map((item, i) => (
              <li key={i}>
                {item.title}: {item.clean} of {item.total} clean
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
