"use client";
/** Part 3: match each symbol to its number. Untimed practice first, then a fixed time. */
import { useCallback, useEffect, useRef, useState } from "react";
import { Circle, Cloud, Heart, Moon, Square, Star, Sun, Triangle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRACTICE_ITEMS, speedRound, SPEED_SECONDS, type Tally } from "../lib/check";
import { focusOnMount, newSeed, PartHeading } from "./shared";

const SYMBOLS = [
  [Circle, "circle"], [Square, "square"], [Triangle, "triangle"], [Star, "star"], [Heart, "heart"],
  [Moon, "moon"], [Sun, "sun"], [Cloud, "cloud"], [Zap, "lightning"],
] as const;

function Symbol({ id, className }: { id: number; className: string }) {
  const [Icon, name] = SYMBOLS[id];
  return <Icon role="img" aria-label={name} className={className} />;
}

type Stage = "intro" | "practice" | "ready" | "timed";

export function SpeedPart({ onDone }: { onDone: (score: Tally | null) => void }) {
  const [stage, setStage] = useState<Stage>("intro");
  const [round, setRound] = useState(() => speedRound(0, 0));
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(SPEED_SECONDS);
  const [feedback, setFeedback] = useState("");
  const score = useRef({ correct: 0, total: 0 });
  const endsAt = useRef(0);

  const begin = (next: "practice" | "timed") => {
    setRound(speedRound(newSeed()));
    setIndex(0);
    setFeedback("");
    score.current = { correct: 0, total: 0 };
    endsAt.current = next === "timed" ? performance.now() + SPEED_SECONDS * 1000 : Infinity;
    setLeft(SPEED_SECONDS);
    setStage(next);
  };

  const answer = useCallback(
    (number: number) => {
      if (performance.now() >= endsAt.current || index >= round.items.length) return;
      const right = round.order[number - 1] === round.items[index];
      if (stage === "practice") {
        setFeedback(right ? "Right." : `Not quite. It is ${round.order.indexOf(round.items[index]) + 1}.`);
        if (!right) return;
        if (index + 1 >= PRACTICE_ITEMS) return setStage("ready");
      } else {
        score.current = { correct: score.current.correct + (right ? 1 : 0), total: score.current.total + 1 };
      }
      setIndex(index + 1);
    },
    [round, index, stage],
  );

  const running = stage === "practice" || stage === "timed";
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
      e.preventDefault();
      answer(Number(e.key));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, answer]);

  useEffect(() => {
    if (stage !== "timed") return;
    const timer = window.setInterval(() => {
      const ms = endsAt.current - performance.now();
      if (ms > 0) return setLeft(Math.ceil(ms / 1000));
      window.clearInterval(timer);
      onDone(score.current);
    }, 200);
    return () => window.clearInterval(timer);
  }, [stage, onDone]);

  if (!running) {
    return (
      <div key={stage} className="space-y-4">
        <PartHeading>Part 3 of 4: Matching speed</PartHeading>
        {stage === "intro" ? (
          <p>
            A key pairs nine symbols with the numbers 1 to 9. For each symbol shown, press its number (keyboard or on-screen). Practise
            first with no time limit, then you have {SPEED_SECONDS} seconds. Be quick and accurate.
          </p>
        ) : (
          <p>
            Practice done. Next is the timed run: {SPEED_SECONDS} seconds. The key changes, and it starts as soon as you press the
            button.
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          This part needs sight and quick key presses. If that does not suit you, skip it. A skipped part is not compared.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="h-11" onClick={() => begin(stage === "intro" ? "practice" : "timed")}>
            {stage === "intro" ? "Practise (not scored)" : "Start the timed run"}
          </Button>
          <Button variant="ghost" className="h-11" onClick={() => onDone(null)}>
            Skip this part
          </Button>
        </div>
      </div>
    );
  }

  const keys = Array.from({ length: 9 }, (_, i) => i + 1);
  return (
    <div key={stage} ref={focusOnMount} tabIndex={-1} className="space-y-4 outline-none">
      <p className="text-sm text-muted-foreground">
        {stage === "practice" ? `Practice ${index + 1} of ${PRACTICE_ITEMS}, no time limit` : <span role="timer">{left} seconds left</span>}
      </p>
      <table className="w-full table-fixed border-collapse text-center">
        <caption className="sr-only">Key: symbol and its number</caption>
        <tbody>
          <tr>
            {round.order.map((id) => (
              <td key={id} className="border p-1">
                <Symbol id={id} className="mx-auto size-5 sm:size-7" />
              </td>
            ))}
          </tr>
          <tr>
            {keys.map((n) => (
              <td key={n} className="border p-1 font-semibold">
                {n}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div aria-live="assertive" className="flex justify-center py-2">
        <Symbol key={index} id={round.items[index]} className="size-20" />
      </div>
      <div className="mx-auto grid max-w-60 grid-cols-3 gap-2" role="group" aria-label="Answer with a number">
        {keys.map((n) => (
          <Button key={n} variant="outline" className="h-12 touch-manipulation text-lg" onClick={() => answer(n)}>
            {n}
          </Button>
        ))}
      </div>
      {stage === "practice" && (
        <div className="space-y-2">
          <p role="status" className="min-h-5 text-sm">
            {feedback}
          </p>
          <Button variant="ghost" className="h-11" onClick={() => setStage("ready")}>
            Skip the practice
          </Button>
        </div>
      )}
    </div>
  );
}
