"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { askAiAction, finishErrorHuntAction, type AskResult } from "./actions";
import { HUNTS, NEVER_PASTE, TASKS } from "./content";

const card = "space-y-3 rounded-xl border border-border bg-card p-4";

export function AskAi() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Ask AI well</h1>
        <p className="text-sm text-muted-foreground">Write a request, improve it, then practise catching mistakes.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <Write />
        <Hunt />
      </div>
    </div>
  );
}

function Write() {
  const [task, setTask] = useState(0);
  const [request, setRequest] = useState("");
  const [result, setResult] = useState<AskResult | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const send = () =>
    start(async () => {
      setError("");
      try {
        const outcome = await askAiAction({ task, request });
        if (outcome.ok) setResult(outcome.data);
        else setError(outcome.error);
      } catch {
        setError("Could not reach the server. Your text is kept. Try again.");
      }
    });

  return (
    <section className={card}>
      <h2 className="font-semibold">1. Write and improve a request</h2>
      <label className="block text-sm">
        Practice task
        <select className="mt-1 h-11 w-full rounded-md border border-border bg-card px-2" value={task} onChange={(e) => { setTask(Number(e.target.value)); setResult(null); }}>
          {TASKS.map((label, index) => <option key={label} value={index}>{label}</option>)}
        </select>
      </label>
      <label className="block text-sm">
        Your request
        <Textarea className="mt-1 min-h-28" maxLength={1500} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Say who it is for, what you want, any limits, and how the answer should look." />
      </label>
      <p className="text-xs text-muted-foreground">Your request is sent to your AI model. {NEVER_PASTE}</p>
      <Button className="h-11" disabled={pending || request.trim().length < 3} onClick={send}>{pending ? "Asking…" : result ? "Send the improved request" : "Send"}</Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {result && (
        <div className="space-y-3 text-sm">
          <h3 className="font-medium">AI answer <span className="text-xs font-normal text-muted-foreground">can be wrong</span></h3>
          <p className="whitespace-pre-wrap break-words">{result.answer}</p>
          {result.missing.length > 0 && (
            <>
              <h3 className="font-medium">What your request did not say</h3>
              <ul className="list-disc pl-5">{result.missing.map((line) => <li key={line}>{line}</li>)}</ul>
            </>
          )}
          <h3 className="font-medium">A clearer version</h3>
          <p className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3">{result.betterRequest}</p>
          <Button variant="outline" className="h-11" onClick={() => setRequest(result.betterRequest.slice(0, 1500))}>Use it, then fill the brackets</Button>
        </div>
      )}
    </section>
  );
}

function Hunt() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const hunt = HUNTS[at];

  const pick = (index: number) => {
    setPicked(index);
    if (at === HUNTS.length - 1) void finishErrorHuntAction().catch(() => {});
  };

  return (
    <section className={card}>
      <h2 className="font-semibold">2. Find the planted mistake ({at + 1} of {HUNTS.length})</h2>
      <p className="text-sm text-muted-foreground">Request: {hunt.request}</p>
      <p className="text-sm">Tap the sentence that is wrong. These answers were written for this exercise.</p>
      {hunt.sentences.map((sentence, index) => (
        <button key={sentence} type="button" disabled={picked !== null} onClick={() => pick(index)} className={`block min-h-11 w-full rounded-lg border p-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring ${picked !== null && index === hunt.wrong ? "border-destructive" : picked === index ? "border-primary" : "border-border"}`}>
          {sentence}
        </button>
      ))}
      {picked !== null && (
        <div role="status" className="space-y-2 text-sm">
          <p><strong>{picked === hunt.wrong ? "You found it. " : "The wrong one is outlined in red. "}</strong>{hunt.why}</p>
          <Button className="h-11" onClick={() => { setAt((at + 1) % HUNTS.length); setPicked(null); }}>{at + 1 < HUNTS.length ? "Next" : "Start again"}</Button>
        </div>
      )}
    </section>
  );
}
