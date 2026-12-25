"use client";
/** Hear a short talk once, say the main point, the feeling and one question, then compare. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { recordListenAction } from "./actions";
import { TALKS } from "./talks";

const ASKS = [
  { key: "point", label: "The main point" },
  { key: "feeling", label: "How the speaker feels" },
  { key: "question", label: "One question you would ask" },
] as const;
const EMPTY = { point: "", feeling: "", question: "" };

export function ListenBack() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState(EMPTY);
  const [shown, setShown] = useState(false);
  const talk = TALKS[index];

  const pick = (next: number) => {
    setIndex(next);
    setAnswers(EMPTY);
    setShown(false);
  };

  return (
    <div className="max-w-2xl space-y-4">
      <div role="group" aria-label="Talk" className="flex flex-wrap gap-2">
        {TALKS.map((item, i) => (
          <Button key={item.id} className="h-auto min-h-11 whitespace-normal" variant={i === index ? "secondary" : "outline"} aria-pressed={i === index} onClick={() => pick(i)}>
            {item.title}
          </Button>
        ))}
      </div>
      <div className="space-y-3 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Listen once. Then answer in your own words, out loud or in writing. Nothing you write is saved or sent.</p>
        <ListenButton key={talk.id} text={talk.text} label="the talk" caption="Play the talk" rate={talk.rate} language="English" className="border border-border" />
        {ASKS.map((ask) => (
          <label key={ask.key} className="block text-sm font-medium">
            {ask.label}
            <Textarea className="mt-1 text-base" rows={2} value={answers[ask.key]} onChange={(event) => setAnswers({ ...answers, [ask.key]: event.target.value })} />
            {shown && <span className="mt-1 block font-normal text-muted-foreground">One good answer: {talk[ask.key]}</span>}
          </label>
        ))}
        {shown ? (
          <div role="status" className="space-y-2 text-sm">
            <p>Compare: what did you miss? There is more than one good answer.</p>
            <p className="text-muted-foreground">Words: {talk.text}</p>
          </div>
        ) : (
          <Button className="h-11" onClick={() => { setShown(true); void recordListenAction(talk.id).catch(() => {}); }}>
            Compare my answers
          </Button>
        )}
      </div>
    </div>
  );
}
