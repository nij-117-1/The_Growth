"use client";
/** One palace round: place an item at each stop, then walk the route again and recall them. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRng } from "../../think/lib/rng";
import { pickWords } from "../lib/generate";
import { sizeFor } from "../lib/levels";
import type { Palace } from "../lib/palace";
import { scoreInOrder } from "../lib/score";
import { focusOnMount, newSeed, Result, StudyClock, useRounds } from "./shared";

export function PalaceWalk({ palace, level, rounds, onClose }: { palace: Palace; level: number; rounds: ReturnType<typeof useRounds>; onClose: () => void }) {
  const { outcome, save, finish, clear, retry } = rounds;
  const make = () => pickWords(createRng(newSeed()), Math.min(palace.places.length, sizeFor("palace", level)));
  const [items, setItems] = useState(make);
  const [step, setStep] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [fields, setFields] = useState<string[]>([]);
  const [empty, setEmpty] = useState(false);
  const places = palace.places.slice(0, items.length);

  const again = () => {
    clear();
    setItems(make());
    setStep(0);
    setStartedAt(null);
    setFields([]);
    setEmpty(false);
  };

  const check = (event: React.FormEvent) => {
    event.preventDefault();
    if (startedAt === null) return;
    if (!fields.some((f) => f?.trim()) && !empty) return setEmpty(true);
    finish(scoreInOrder(items, fields), performance.now() - startedAt);
  };

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4" aria-label={`Walking ${palace.name}`}>
      {outcome ? (
        <Result outcome={outcome} level={rounds.level} save={save} labels={places} onRetry={retry} onAgain={again} />
      ) : startedAt === null ? (
        <>
          <p className="text-sm text-muted-foreground">
            Stop {step + 1} of {items.length} in {palace.name}
          </p>
          <StudyClock />
          <div key={step} ref={focusOnMount} tabIndex={-1} className="space-y-2 outline-none">
            <h2 className="break-words text-lg font-semibold">{places[step]}</h2>
            <p className="break-words text-3xl font-bold">{items[step]}</p>
            <p className="text-sm text-muted-foreground">
              Imagine a giant {items[step]} right here. Make it move, make a noise, get in your way.
            </p>
          </div>
          <Button className="h-11 w-full sm:w-auto" onClick={() => (step + 1 < items.length ? setStep(step + 1) : setStartedAt(performance.now()))}>
            {step + 1 < items.length ? "Next place" : "Recall the items"}
          </Button>
        </>
      ) : (
        <form onSubmit={check} className="space-y-4" autoComplete="off">
          <h2 ref={focusOnMount} tabIndex={-1} className="font-semibold outline-none">
            Walk {palace.name} again. What is at each place?
          </h2>
          <ol className="space-y-2">
            {places.map((place, i) => (
              <li key={i} className="space-y-1">
                <Label htmlFor={`place-${i}`} className="break-words">
                  {i + 1}. {place}
                </Label>
                <Input
                  id={`place-${i}`}
                  className="h-11 text-base"
                  autoCapitalize="none"
                  value={fields[i] ?? ""}
                  onChange={(e) => setFields((old) => Object.assign([...old], { [i]: e.target.value }))}
                />
              </li>
            ))}
          </ol>
          {empty && (
            <p role="alert" className="text-sm text-destructive">
              Nothing typed yet. Press the button again to see the answers anyway.
            </p>
          )}
          <Button type="submit" className="h-11 w-full sm:w-auto">
            Check my answer
          </Button>
        </form>
      )}
      <Button variant="ghost" className="h-11" onClick={() => { clear(); onClose(); }}>
        Back to my palaces
      </Button>
    </section>
  );
}
