/** "Hear it, pick it" and "see it, pick or type the reading". Answers are checked in code. */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recordMistakeAction, recordPracticeAction } from "@/features/linguistic/memory/actions";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { buildRound, isRightReading, optionLabel, type DrillMode, type Question, type SoundSet } from "../lib/drill";

export function Drill({ set, language }: { set: SoundSet; language: string }) {
  const lang = speechLang(language);
  const [groups, setGroups] = useState<number[]>([0]);
  const [mode, setMode] = useState<DrillMode>("see");
  const [typing, setTyping] = useState(false);
  const [round, setRound] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [typed, setTyped] = useState("");
  const [answer, setAnswer] = useState<{ text: string; ok: boolean } | null>(null);
  const askTyping = typing && set.typable && mode === "see";

  function start() {
    const pool = set.groups.flatMap((group) => group.items);
    const asked = set.groups.filter((_, i) => groups.includes(i)).flatMap((group) => group.items);
    setRound(buildRound(asked, pool, mode, set.latin, Math.random));
    setIndex(0);
    setRight(0);
    setAnswer(null);
    setTyped("");
  }

  if (!round) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        <div role="group" aria-label="Groups to practise" className="flex flex-wrap gap-2">
          {set.groups.map((group, i) => (
            <Button key={group.title + i} type="button" className="h-11 md:h-9" variant={groups.includes(i) ? "secondary" : "outline"} aria-pressed={groups.includes(i)}
              onClick={() => setGroups((now) => (now.includes(i) ? now.filter((n) => n !== i) : [...now, i]))}>
              <span dir="auto">{group.title}</span>
            </Button>
          ))}
        </div>
        <div role="group" aria-label="Drill type" className="flex flex-wrap gap-2">
          <Button type="button" className="h-11 md:h-9" variant={mode === "see" ? "secondary" : "outline"} aria-pressed={mode === "see"} onClick={() => setMode("see")}>
            See it, give the reading
          </Button>
          <Button type="button" className="h-11 md:h-9" variant={mode === "hear" ? "secondary" : "outline"} aria-pressed={mode === "hear"} onClick={() => setMode("hear")}>
            Hear it, pick it
          </Button>
        </div>
        {set.typable && mode === "see" && (
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={typing} onChange={(event) => setTyping(event.target.checked)} />
            Type the reading instead of picking
          </label>
        )}
        <Button type="button" className="h-11 md:h-9" disabled={groups.length === 0} onClick={start}>Start</Button>
      </div>
    );
  }

  if (index >= round.length) {
    return (
      <div role="status" className="space-y-3 rounded-lg border border-border bg-card p-4">
        <p className="text-sm font-medium">
          {round.length === 0 ? "Nothing in these groups can be asked this way. Pick other groups." : `${right} of ${round.length} right.`}
        </p>
        <div className="flex flex-wrap gap-2">
          {round.length > 0 && <Button type="button" className="h-11 md:h-9" onClick={start}>Again</Button>}
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => setRound(null)}>Change groups or drill</Button>
        </div>
      </div>
    );
  }

  const { item, options } = round[index];

  function submit(text: string, ok: boolean) {
    if (answer || !text.trim()) return;
    setAnswer({ text, ok });
    if (ok) setRight((n) => n + 1);
    else
      void recordMistakeAction({ wrong: text, right: item.char, note: `Reads "${item.reading}"`, activity: "sounds" }).catch(() => {});
  }

  function next() {
    if (round && index + 1 === round.length) {
      void recordPracticeAction({ activity: "sounds", topic: `${set.title} (${mode})`.slice(0, 200) }).catch(() => {});
    }
    setIndex(index + 1);
    setAnswer(null);
    setTyped("");
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">Question {index + 1} of {round.length}</p>
      <div className="flex justify-center">
        {mode === "hear" ? (
          <ListenButton key={index} text={item.say} language={language} rate={0.8} label="the sound" caption="Play sound" className="border border-border" />
        ) : (
          <p lang={lang} dir="auto" className="text-6xl font-semibold">{item.char}</p>
        )}
      </div>

      {askTyping ? (
        <form className="mx-auto flex max-w-sm gap-2" onSubmit={(event) => { event.preventDefault(); submit(typed, isRightReading(item, typed)); }}>
          <Input autoFocus key={index} aria-label="Reading" autoCapitalize="none" autoComplete="off" className="h-11" value={typed} readOnly={Boolean(answer)} onChange={(event) => setTyped(event.target.value)} />
          <Button type="submit" className="h-11" disabled={Boolean(answer) || !typed.trim()}>Check</Button>
        </form>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {options.map((option) => {
            const label = optionLabel(option, mode, set.latin);
            return (
              <Button key={option.char + option.reading} type="button" variant={answer && option === item ? "default" : "outline"} className="h-auto min-h-14 whitespace-normal text-2xl" disabled={Boolean(answer) && option !== item}
                onClick={() => submit(label, option === item)}>
                <span lang={mode === "hear" ? lang : undefined} dir="auto">{label}</span>
              </Button>
            );
          })}
        </div>
      )}

      <div role="status" className="space-y-2 text-center">
        {answer && (
          <>
            <p className={answer.ok ? "text-sm font-medium text-success" : "text-sm font-medium text-destructive"}>
              {answer.ok ? "Right." : "Not quite."} <span lang={lang} dir="auto">{item.char}</span> reads “{item.reading}”.
            </p>
            <Button type="button" autoFocus className="h-11 md:h-9" onClick={next}>
              {index + 1 === round.length ? "See result" : "Next"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
