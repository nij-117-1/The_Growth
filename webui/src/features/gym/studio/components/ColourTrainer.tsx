"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the drill sits beside a progress panel on desktop instead of one narrow column; after a check each slider says which way it is off and by how much, with both numbers; the opposite answer shows the hue numbers; progress shows today and the last 7 days for each drill, with an example when empty. Saving is unchanged: one result per check.
/** Mix a colour by eye, or find its opposite. Swatch colours are the exercise data, so they are inline. */
import { useState } from "react";
import Link from "next/link";
import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeaturePage } from "@/features/common/components/feature-page";
import { PageHeader } from "@/features/common/components/page-header";
import { EmptyState, ErrorState } from "@/features/common/components/states";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { complementRound, css, matchScore, randomColour, type Hsl } from "../lib/colour";
import { closenessWord, matchFeedback, oppositeHue, practiceSummary, type PracticeSummary } from "../lib/colour-feedback";
import { Choices } from "./Choices";
import { useResults, type History } from "./results";

const START: Hsl = { h: 180, s: 50, l: 50 };
const SLIDERS = [
  { key: "h", label: "Hue (which colour)", max: 359, unit: "°" },
  { key: "s", label: "Saturation (how strong)", max: 100, unit: "%" },
  { key: "l", label: "Lightness (how light)", max: 100, unit: "%" },
] as const;

function Swatch({ colour, label }: { colour: Hsl; label: string }) {
  return (
    <figure className="min-w-0 flex-1 space-y-1">
      <div role="img" aria-label={`${label} colour`} className="h-28 rounded-xl border sm:h-40" style={{ background: css(colour) }} />
      <figcaption className="text-center text-sm text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

type Results = ReturnType<typeof useResults>;

function Match({ first, results }: { first: Hsl; results: Results }) {
  const [target, setTarget] = useState(first);
  const [guess, setGuess] = useState<Hsl>(START);
  const [score, setScore] = useState<number | null>(null);
  const checked = score !== null;
  return (
    <section aria-label="Match the colour" className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <div className="space-y-1">
        <p className="font-medium">Move the sliders until your colour looks like the target.</p>
        <p className="text-sm text-muted-foreground">Start with hue (the colour family), then saturation (how strong), then lightness (how light).</p>
      </div>
      <div className="flex gap-3">
        <Swatch colour={target} label="Target" />
        <Swatch colour={guess} label="Yours" />
      </div>
      {SLIDERS.map((slider) => (
        <label key={slider.key} className="block text-sm font-medium">
          <span className="flex items-baseline justify-between gap-2">
            {slider.label}
            <span className="tabular-nums text-muted-foreground">
              {guess[slider.key]}
              {slider.unit}
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={slider.max}
            value={guess[slider.key]}
            aria-valuetext={`${guess[slider.key]}${slider.unit}`}
            disabled={checked}
            className="mt-1 block h-11 w-full accent-primary"
            onChange={(event) => setGuess({ ...guess, [slider.key]: Number(event.target.value) })}
          />
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        {checked ? (
          <Button
            className="h-11 sm:h-11"
            onClick={() => {
              setTarget(randomColour(Math.random));
              setGuess(START);
              setScore(null);
            }}
          >
            Next colour
          </Button>
        ) : (
          <>
            <Button
              className="h-11 sm:h-11"
              onClick={() => {
                const value = matchScore(target, guess);
                setScore(value);
                results.save({ activity: "colour.match", correct: value, total: 100 });
              }}
            >
              Check my match
            </Button>
            <Button variant="outline" className="h-11 sm:h-11" onClick={() => setGuess(START)}>
              Reset sliders
            </Button>
          </>
        )}
      </div>
      <div role="status" className="space-y-2 text-sm">
        {checked && (
          <>
            <p className="font-semibold">
              {score} out of 100. {closenessWord(score)}.
            </p>
            <ul className="list-inside list-disc space-y-1 text-muted-foreground">
              {matchFeedback(target, guess).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function Opposite({ first, results }: { first: ReturnType<typeof complementRound>; results: Results }) {
  const [round, setRound] = useState(first);
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const opposite = oppositeHue(round.base.h);
  return (
    <section aria-label="Find the opposite colour" className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <div className="space-y-1">
        <p className="font-medium">Which colour sits opposite this one on the colour wheel?</p>
        <p className="text-sm text-muted-foreground">Opposite means halfway round the wheel, 180° from the start hue.</p>
      </div>
      <div className="flex">
        <Swatch colour={round.base} label="Start" />
      </div>
      <div role="group" aria-label="Your answer" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {round.options.map((option, i) => (
          <button
            key={i}
            type="button"
            disabled={answered}
            onClick={() => {
              setPicked(i);
              results.save({ activity: "colour.opposite", correct: i === round.answer ? 1 : 0, total: 1 });
            }}
            className={`space-y-1 rounded-xl border-2 p-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default ${answered && i === round.answer ? "border-primary font-bold" : "border-transparent"}`}
          >
            <span className="block h-20 rounded-lg border" aria-hidden="true" style={{ background: css(option) }} />
            <span className="block">
              {answered && i === round.answer ? "✓ " : answered && picked === i ? "✗ " : ""}Option {i + 1}
            </span>
            {answered && <span className="block text-xs text-muted-foreground">Hue {option.h}°</span>}
          </button>
        ))}
      </div>
      <Button
        className="h-11 sm:h-11"
        variant={answered ? "default" : "outline"}
        onClick={() => {
          setRound(complementRound(Math.random));
          setPicked(null);
        }}
      >
        {answered ? "Next colour" : "Skip"}
      </Button>
      <div role="status" className="text-sm">
        {answered &&
          (picked === round.answer ? (
            <p>{`Yes: option ${round.answer + 1} is opposite. Start hue ${round.base.h}°, opposite hue ${opposite}°.`}</p>
          ) : (
            <p>
              {`Not quite: option ${round.answer + 1} is opposite (hue ${opposite}°). You picked option ${picked + 1}, hue ${round.options[picked].h}°.`}
            </p>
          ))}
      </div>
    </section>
  );
}

function ModeLine({ name, summary }: { name: string; summary: PracticeSummary }) {
  const { now, before } = summary.week;
  const week =
    now !== null
      ? `Last 7 days: ${now}%.${before === null ? "" : ` The 7 days before: ${before}%.`}`
      : before !== null
        ? `Nothing yet this week. The week before: ${before}%.`
        : "No results in the last two weeks.";
  const today = summary.today
    ? `Today: ${summary.today.checks} ${summary.today.checks === 1 ? "check" : "checks"}, ${summary.today.percent}% on average.`
    : "No checks today yet.";
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{name}</p>
      <p className="text-sm text-muted-foreground">{today}</p>
      <p className="text-sm text-muted-foreground">{week}</p>
    </div>
  );
}

function Progress({ results }: { results: Results }) {
  const match = practiceSummary(results.rows, results.today, "colour.match");
  const opposite = practiceSummary(results.rows, results.today, "colour.opposite");
  const none = match.count === 0 && opposite.count === 0;
  return (
    <section aria-labelledby="progress-title" className="space-y-4 rounded-xl border bg-card p-4">
      <h2 id="progress-title" className="text-base font-semibold">
        Your progress
      </h2>
      {results.unread && <p className="text-sm text-muted-foreground">Your earlier results could not be loaded.</p>}
      {none && !results.unread ? (
        <EmptyState icon={Palette} title="No scores yet">
          Check one match. For example, a score of 90 means the two colours look almost the same. Each check is saved here.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          <ModeLine name="Match a colour" summary={match} />
          <ModeLine name="Find the opposite" summary={opposite} />
        </div>
      )}
      {results.failed && <ErrorState message="Your last result was not saved. You can keep practising." />}
    </section>
  );
}

export function ColourTrainer({ history, firstMatch, firstOpposite }: { history: History; firstMatch: Hsl; firstOpposite: ReturnType<typeof complementRound> }) {
  const results = useResults(history);
  const [mode, setMode] = useState<"match" | "opposite">("match");
  return (
    <>
      <SetPageTitle title="" />
      <FeaturePage
        header={
          <div className="space-y-3">
            <nav aria-label="Back" className="text-sm">
              <Link href="/create/studio/art" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
                ← Drawing and art
              </Link>
            </nav>
            <PageHeader icon={Palette} title="Colour trainer" description="Train your eye. Your scores are saved." />
          </div>
        }
        aside={<Progress results={results} />}
        asideLabel="Your progress"
      >
        <Choices
          label="Practise"
          value={mode}
          options={[
            { value: "match", label: "Match a colour" },
            { value: "opposite", label: "Find the opposite" },
          ]}
          onChange={setMode}
        />
        {mode === "match" ? <Match first={firstMatch} results={results} /> : <Opposite first={firstOpposite} results={results} />}
      </FeaturePage>
    </>
  );
}
