"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { finishScamRoundAction } from "./actions";
import { ACTIONS, MESSAGES, VERDICTS, reviewPicks } from "./messages";

const choice = "flex min-h-11 items-start gap-3 py-2 text-sm";

export function SpotScam() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [verdict, setVerdict] = useState("");
  const [action, setAction] = useState("");
  const [shown, setShown] = useState(false);
  const [finished, setFinished] = useState(false);

  const message = MESSAGES[at];
  const all = [message.from, ...message.parts];
  const review = reviewPicks(message, picked);

  const go = (index: number) => {
    setAt(index);
    setPicked(new Set());
    setVerdict("");
    setAction("");
    setShown(false);
  };
  const toggle = (index: number) =>
    setPicked((old) => {
      const next = new Set(old);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  const next = () => {
    if (at + 1 < MESSAGES.length) return go(at + 1);
    setFinished(true);
    void finishScamRoundAction().catch(() => {});
  };

  if (finished) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <h1 className="text-2xl font-bold">Round finished</h1>
        <p>The habit to keep: stop, do not use the message&apos;s own link or number, and check another way. If you already paid or shared a password, contact your bank at once and change that password.</p>
        <p className="text-sm text-muted-foreground">Reporting is country-specific. In the UK, forward scam texts to 7726 and scam emails to report@phishing.gov.uk.</p>
        <div className="flex flex-wrap gap-2">
          <Button className="h-11" onClick={() => { setFinished(false); go(0); }}>Practise again</Button>
          <Button asChild variant="outline" className="h-11"><Link href="/skills/digital-skills">Digital skills steps</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Spot the scam</h1>
        <p className="text-sm text-muted-foreground">All messages are made up. Message {at + 1} of {MESSAGES.length}.</p>
      </header>
      <section aria-label={message.kind} className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">{message.kind}. Tap anything that looks wrong.</h2>
        {all.map((part, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={picked.has(index)}
            disabled={shown}
            onClick={() => toggle(index)}
            className={`block min-h-11 w-full break-words rounded-lg border p-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring ${picked.has(index) ? "border-primary bg-accent" : "border-border"}`}
          >
            {index === 0 && <span className="text-muted-foreground">From: </span>}
            {part.text}
          </button>
        ))}
      </section>

      <fieldset disabled={shown}>
        <legend className="font-semibold">What is it?</legend>
        {VERDICTS.map((value) => (
          <label key={value} className={choice}>
            <input type="radio" name="verdict" className="mt-0.5 size-5 accent-primary" checked={verdict === value} onChange={() => setVerdict(value)} />
            {value}
          </label>
        ))}
      </fieldset>
      <fieldset disabled={shown}>
        <legend className="font-semibold">What would you do?</legend>
        {ACTIONS.map((item) => (
          <label key={item.id} className={choice}>
            <input type="radio" name="action" className="mt-0.5 size-5 accent-primary" checked={action === item.id} onChange={() => setAction(item.id)} />
            {item.label}
          </label>
        ))}
      </fieldset>

      {!shown ? (
        <Button className="h-11" disabled={!verdict || !action} onClick={() => setShown(true)}>Show the clues</Button>
      ) : (
        <section role="status" className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
          <h2 className="text-base font-semibold">{message.scam ? "This one is a scam" : "This one is genuine"}</h2>
          <p>{message.explain}</p>
          {review.found.length + review.missed.length > 0 && (
            <ul className="list-disc space-y-1 pl-5">
              {[...review.found.map((c) => ({ ...c, got: true })), ...review.missed.map((c) => ({ ...c, got: false }))].map((c) => (
                <li key={c.index}><strong>{c.got ? "You spotted" : "Also look at"}: </strong>“{c.text}”. {c.clue}</li>
              ))}
            </ul>
          )}
          {review.extra > 0 && <p className="text-muted-foreground">Some of what you tapped is normal wording. Being careful is fine.</p>}
          <p>{ACTIONS.find((item) => item.id === action)?.safe ? "Your choice of what to do was the safe one." : `Safer: ${ACTIONS[0].label}`}</p>
          <Button className="h-11" onClick={next}>{at + 1 < MESSAGES.length ? "Next message" : "Finish"}</Button>
        </section>
      )}
    </div>
  );
}
