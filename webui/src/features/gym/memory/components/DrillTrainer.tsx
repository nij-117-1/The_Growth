"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a start screen with a worked example and the
// recent rounds, a "Next" drill after each result, and a visible score history, so the next step is always one tap.
/** Words, numbers, names and ordered list: tip, study, type it back, see what was missed, again. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createRng } from "../../think/lib/rng";
import { EXERCISES, type Activity, type DrillActivity } from "../lib/exercises";
import { GROCERIES, makeDigits, makePeople, pickWords, type Person } from "../lib/generate";
import { sizeFor } from "../lib/levels";
import type { RecentRound } from "../lib/next";
import { scoreAnyOrder, scoreDigits, scoreInOrder } from "../lib/score";
import { Face } from "./Face";
import { UseOnYourOwn } from "./UseOnYourOwn";
import { BackLink, focusOnMount, newSeed, RecentRounds, Result, StudyClock, useRounds } from "./shared";

interface Material {
  words: string[];
  digits: string;
  people: Person[];
  /** The order people are asked about. */
  asked: Person[];
}

function makeMaterial(activity: DrillActivity, level: number, seed: number): Material {
  const rng = createRng(seed);
  const size = sizeFor(activity, level);
  const words = activity === "words" ? pickWords(rng, size) : activity === "list" ? pickWords(rng, size, GROCERIES) : [];
  const people = activity === "names" ? makePeople(rng, size) : [];
  return { words, digits: activity === "numbers" ? makeDigits(rng, size) : "", people, asked: rng.shuffle(people) };
}

const UNIT: Record<DrillActivity, string> = { words: "words", numbers: "digits", names: "people", list: "items" };

export function DrillTrainer({
  activity,
  initialLevel,
  history,
  next,
}: {
  activity: DrillActivity;
  initialLevel: number;
  /** Earlier rounds of this drill, newest first, from the server. */
  history: RecentRound[];
  /** The drill to suggest after a result. */
  next: Activity;
}) {
  const info = EXERCISES[activity];
  const { level, outcome, save, finish, clear, retry } = useRounds(activity, initialLevel);
  const [material, setMaterial] = useState<Material | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [fields, setFields] = useState<string[]>([]);
  const [empty, setEmpty] = useState(false);
  const recalling = startedAt !== null;

  const start = () => {
    clear();
    setText("");
    setFields([]);
    setEmpty(false);
    setStartedAt(null);
    setMaterial(makeMaterial(activity, level, newSeed()));
  };

  const setField = (i: number, value: string) => setFields((old) => Object.assign([...old], { [i]: value }));

  const check = (event: React.FormEvent) => {
    event.preventDefault();
    if (!material || startedAt === null) return;
    const answered = activity === "words" || activity === "numbers" ? text.trim() : fields.some((f) => f?.trim());
    // An empty answer is allowed, but only on a second press.
    if (!answered && !empty) return setEmpty(true);
    const score =
      activity === "words"
        ? scoreAnyOrder(material.words, text)
        : activity === "numbers"
          ? scoreDigits(material.digits, text)
          : activity === "names"
            ? scoreInOrder(material.asked.map((p) => p.name), fields)
            : scoreInOrder(material.words, fields);
    finish(score, performance.now() - startedAt);
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <BackLink href="/remember/memory" label="Memory Drills" />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{info.title}</h1>
        <p className="text-sm text-muted-foreground">{info.blurb}</p>
      </header>
      <p className="rounded-xl border bg-muted p-3 text-sm">
        <span className="font-semibold">Technique: </span>
        {info.tip}
      </p>

      <section className="space-y-4 rounded-xl border bg-card p-4" aria-label="Round">
        {!material ? (
          <>
            <p>
              Level {level}: {sizeFor(activity, level)} {UNIT[activity]}.
            </p>
            <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
              <li>Study the {UNIT[activity]} for as long as you like.</li>
              <li>Hide them and type them back.</li>
              <li>Check, and see what you missed.</li>
            </ol>
            <p className="rounded-lg border p-3 text-sm">
              <span className="font-semibold">Example, not your drill: </span>
              {info.example}
            </p>
            <RecentRounds rounds={history} />
            <Button className="h-11 w-full sm:w-auto" onClick={start}>
              Start
            </Button>
          </>
        ) : outcome ? (
          <>
          <Result
            outcome={outcome}
            level={level}
            save={save}
            labels={
              activity === "names"
                ? material.asked.map((p) => `Who ${p.description}`)
                : activity === "words"
                  ? undefined
                  : outcome.score.marks.map((_, i) => `Position ${i + 1}`)
            }
            history={history}
            next={next}
            onRetry={retry}
            onAgain={start}
          />
          <UseOnYourOwn />
          </>
        ) : !recalling ? (
          <>
            <h2 ref={focusOnMount} tabIndex={-1} className="font-semibold outline-none">
              Study these
            </h2>
            <StudyClock />
            {activity === "numbers" && <p className="break-all font-mono text-3xl tracking-widest">{material.digits.replace(/(\d{3})(?=\d)/g, "$1 ")}</p>}
            {activity === "words" && (
              <ul className="grid grid-cols-2 gap-2 text-lg sm:grid-cols-3">
                {material.words.map((word) => (
                  <li key={word} className="rounded-lg border p-2 text-center">{word}</li>
                ))}
              </ul>
            )}
            {activity === "list" && (
              <ol className="list-inside list-decimal space-y-1 text-lg">
                {material.words.map((word) => (
                  <li key={word}>{word}</li>
                ))}
              </ol>
            )}
            {activity === "names" && (
              <ul className="grid gap-2 sm:grid-cols-2">
                {material.people.map((person) => (
                  <li key={person.name} className="flex items-center gap-3 rounded-lg border p-3">
                    <Face feature={person.feature} />
                    <span className="min-w-0">
                      <span className="block text-lg font-semibold">{person.name}</span>
                      <span className="text-sm text-muted-foreground">{person.description}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Button className="h-11 w-full sm:w-auto" onClick={() => setStartedAt(performance.now())}>
              Hide and recall
            </Button>
          </>
        ) : (
          <form onSubmit={check} className="space-y-4" autoComplete="off">
            <h2 ref={focusOnMount} tabIndex={-1} className="font-semibold outline-none">
              {activity === "words" && `Type the ${material.words.length} words, in any order`}
              {activity === "numbers" && `Type the ${material.digits.length} digits, in order`}
              {activity === "names" && "Who is each person?"}
              {activity === "list" && "Type the list in the same order"}
            </h2>
            {activity === "words" && (
              <div className="space-y-2">
                <Label htmlFor="recall">Words, separated by spaces, commas or new lines</Label>
                <Textarea id="recall" rows={6} className="text-base" value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="none" spellCheck={false} />
              </div>
            )}
            {activity === "numbers" && (
              <div className="space-y-2">
                <Label htmlFor="recall">Digits</Label>
                <Input id="recall" inputMode="numeric" className="h-11 font-mono text-lg" value={text} onChange={(e) => setText(e.target.value)} />
              </div>
            )}
            {activity === "names" && (
              <ul className="grid gap-3 sm:grid-cols-2">
                {material.asked.map((person, i) => (
                  <li key={person.name} className="flex items-center gap-3 rounded-lg border p-3">
                    <Face feature={person.feature} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <Label htmlFor={`name-${i}`}>Name of the person who {person.description}</Label>
                      <Input id={`name-${i}`} className="h-11 text-base" value={fields[i] ?? ""} onChange={(e) => setField(i, e.target.value)} spellCheck={false} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {activity === "list" && (
              <ol className="space-y-2">
                {material.words.map((_, i) => (
                  <li key={i} className="space-y-1">
                    <Label htmlFor={`item-${i}`}>Item {i + 1}</Label>
                    <Input id={`item-${i}`} className="h-11 text-base" value={fields[i] ?? ""} onChange={(e) => setField(i, e.target.value)} autoCapitalize="none" />
                  </li>
                ))}
              </ol>
            )}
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
      </section>
    </div>
  );
}
