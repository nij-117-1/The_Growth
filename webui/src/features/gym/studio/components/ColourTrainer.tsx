"use client";
/** Mix a colour by eye, or find its opposite. Swatch colours are the exercise data, so they are inline. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { complementRound, css, matchScore, randomColour, type Hsl } from "../lib/colour";
import { Choices } from "./Choices";
import { ProgressNote, useResults, type History } from "./results";

const START: Hsl = { h: 180, s: 50, l: 50 };
const SLIDERS = [
  { key: "h", label: "Hue (which colour)", max: 359 },
  { key: "s", label: "Saturation (how strong)", max: 100 },
  { key: "l", label: "Lightness (how light)", max: 100 },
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
  return (
    <section aria-label="Match the colour" className="space-y-4 rounded-xl border bg-card p-4">
      <p className="font-medium">Move the sliders until your colour looks like the target.</p>
      <div className="flex gap-3">
        <Swatch colour={target} label="Target" />
        <Swatch colour={guess} label="Yours" />
      </div>
      {SLIDERS.map((slider) => (
        <label key={slider.key} className="block text-sm font-medium">
          {slider.label}
          <input
            type="range"
            min={0}
            max={slider.max}
            value={guess[slider.key]}
            disabled={score !== null}
            className="block h-11 w-full accent-primary"
            onChange={(event) => setGuess({ ...guess, [slider.key]: Number(event.target.value) })}
          />
        </label>
      ))}
      {score === null ? (
        <Button className="h-11 sm:h-11" onClick={() => {
          const value = matchScore(target, guess);
          setScore(value);
          results.save({ activity: "colour.match", correct: value, total: 100 });
        }}>
          Check my match
        </Button>
      ) : (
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
      )}
      <p role="status" className="text-sm">
        {score !== null &&
          `${score} out of 100. Target: hue ${target.h}, saturation ${target.s}, lightness ${target.l}. Yours: ${guess.h}, ${guess.s}, ${guess.l}.`}
      </p>
    </section>
  );
}

function Opposite({ first, results }: { first: ReturnType<typeof complementRound>; results: Results }) {
  const [round, setRound] = useState(first);
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <section aria-label="Find the opposite colour" className="space-y-4 rounded-xl border bg-card p-4">
      <p className="font-medium">Which colour sits opposite this one on the colour wheel?</p>
      <div className="flex">
        <Swatch colour={round.base} label="Start" />
      </div>
      <div role="group" aria-label="Your answer" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {round.options.map((option, i) => (
          <button
            key={i}
            type="button"
            disabled={picked !== null}
            onClick={() => {
              setPicked(i);
              results.save({ activity: "colour.opposite", correct: i === round.answer ? 1 : 0, total: 1 });
            }}
            className={`space-y-1 rounded-xl border-2 p-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring ${picked !== null && i === round.answer ? "border-primary font-bold" : "border-transparent"}`}
          >
            <span className="block h-20 rounded-lg border" style={{ background: css(option) }} />
            {picked !== null && i === round.answer ? "✓ " : picked === i ? "✗ " : ""}Option {i + 1}
          </button>
        ))}
      </div>
      <Button
        className="h-11 sm:h-11"
        variant={picked === null ? "outline" : "default"}
        onClick={() => {
          setRound(complementRound(Math.random));
          setPicked(null);
        }}
      >
        {picked === null ? "Skip" : "Next colour"}
      </Button>
      <p role="status" className="text-sm">
        {picked !== null && `${picked === round.answer ? "Yes" : "Not quite"}: option ${round.answer + 1} is opposite. Opposites make each other look stronger.`}
      </p>
    </section>
  );
}

export function ColourTrainer({ history, firstMatch, firstOpposite }: { history: History; firstMatch: Hsl; firstOpposite: ReturnType<typeof complementRound> }) {
  const results = useResults(history);
  const [mode, setMode] = useState<"match" | "opposite">("match");
  return (
    <div className="space-y-4">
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
      <ProgressNote results={results} prefix={`colour.${mode}`} empty="Try one to set your starting point." />
    </div>
  );
}
