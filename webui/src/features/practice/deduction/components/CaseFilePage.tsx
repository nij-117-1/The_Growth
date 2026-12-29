/** Case File: read cluttered scraps, judge each claim, and pin the scraps that prove it. */
"use client";

import { useState, useTransition } from "react";
import { Loader2, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";
import { newCaseAction } from "../actions";
import { grade, habit, type Outcome } from "../lib/grade";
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
}

const cleanCount = (outcomes: readonly Outcome[]) => outcomes.filter((o) => o === "clean").length;

const HEADLINES: Record<Outcome, string> = {
  clean: "Clean deduction.",
  "too-far": "You jumped too far.",
  "too-cautious": "You were too cautious.",
  "missing-proof": "Right verdict, but your proof is missing a key scrap.",
  "extra-pins": "Right verdict, though you pinned more than was needed.",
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
          Read the clutter, decide how sure it lets you be, and pin the scraps that show it. Cases are written by AI and can
          contain mistakes. Only your theme and level are sent to the model.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border bg-card p-4">
        <Choice label="Theme" options={THEMES} value={request.theme} disabled={busy} onChange={(theme) => setRequest({ ...request, theme })} />
        <Choice label="Level" options={LEVELS} value={request.level} disabled={busy} onChange={(level) => setRequest({ ...request, level })} />
        <Button type="button" className="min-h-11" disabled={busy || !hydrated} onClick={newCase}>
          {busy && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />}
          {armed ? "Tap again to drop this case" : "New case"}
        </Button>
      </div>

      {busy && <p role="status" className="text-sm text-muted-foreground">Writing a case and checking that it is fair. This takes two steps.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {!game && hydrated && !busy && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          For example: a shop receipt lists cat litter. Does that prove the shopper owns a cat? Press New case to try one.
        </p>
      )}

      {game && claim && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section aria-labelledby="scraps-heading" className="space-y-2 max-lg:order-2">
            <h2 id="scraps-heading" className="font-semibold">{game.data.title}</h2>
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
            <p className="text-sm text-muted-foreground">Case {(game.past?.length ?? 0) + 1} · Claim {at + 1} of {total}</p>
            <h2 className="text-lg font-semibold">{claim.claim}</h2>
            <Choice label="How sure can you be?" options={VERDICTS} value={game.pick} disabled={game.checked} onChange={(pick) => setGame({ ...game, pick })} />
            <p className="text-sm text-muted-foreground">
              Proven: nothing else explains it. Likely: the best explanation. Not shown: the scraps do not support it.
            </p>
            <p className="text-sm">{game.pins.length} scrap(s) pinned. “Not shown” needs none.</p>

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
              <Button
                type="button"
                className="min-h-11"
                disabled={!game.pick}
                onClick={() => game.pick && setGame({ ...game, checked: true, outcomes: [...game.outcomes, grade(claim, game.pick, game.pins)] })}
              >
                Check my deduction
              </Button>
            ) : !finished ? (
              <Button type="button" className="min-h-11" onClick={() => setGame({ ...game, checked: false, pick: null, pins: [] })}>
                Next claim
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">Press New case for another.</p>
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
