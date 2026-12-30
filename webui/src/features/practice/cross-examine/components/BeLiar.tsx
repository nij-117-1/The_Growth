/** Be the liar: write a cover story, then keep it straight under questioning. */
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import type { ActionResult } from "@/lib/action-result";
import { interrogateAction, judgeAction, newCoverAction } from "../actions/liar";
import {
  ANSWER_SECONDS, MAX_QUESTIONS, MAX_REPLY_CHARS, MAX_STORY_CHARS,
  type CaseRequest, type CoverCase, type Reply, type Verdict,
} from "../types";
import { CaseSetup, CONFIRM_MS } from "./shared";

interface Game {
  sealed: string;
  data: CoverCase;
  /** Empty until the story is handed in. */
  story: string;
  replies: Reply[];
  /** The question waiting for an answer. */
  question: string;
  verdict: Verdict | null;
  past: { title: string; result: string }[];
}

const HEADLINES: Record<Verdict["outcome"], string> = {
  caught: "Caught.",
  stonewalled: "Not believed. You dodged too many questions.",
  believed: "Believed. Your story held.",
};

/** Counts down once from ANSWER_SECONDS while running, then calls onEnd. Mount it again per question. */
function Countdown({ running, onEnd }: { running: boolean; onEnd: () => void }) {
  const [left, setLeft] = useState(ANSWER_SECONDS);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (!running || left <= 0) return;
    const timer = window.setTimeout(() => {
      setLeft(left - 1);
      if (left === 1) end.current();
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [running, left]);
  return (
    <p className="text-sm text-muted-foreground" role="timer">
      {left > 0 ? `${left} seconds left` : "Time is up. Your answer is sent as it is."}
    </p>
  );
}

export function BeLiar({ active }: { active: boolean }) {
  const { value: game, setValue: setGame, hydrated } = usePersistedState<Game | null>({
    key: "practice.cross-examine.liar.v1",
    initialValue: null,
  });
  const [request, setRequest] = useState<CaseRequest>({ setting: "Office", level: "Medium" });
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState("");
  const [armed, setArmed] = useState(false);
  const [busy, startTransition] = useTransition();

  const done = !!game?.verdict;
  const asked = game?.replies.length ?? 0;

  function run<T>(message: string, call: () => Promise<ActionResult<T>>, apply: (data: T) => void) {
    setError("");
    setWaiting(message);
    startTransition(async () => {
      const finish = trackSessionWork("practice.cross-examine");
      try {
        const result = await call();
        if (!result.ok) setError(result.error);
        else apply(result.data);
      } catch {
        setError("Could not reach the server. Try again.");
      } finally {
        finish();
      }
    });
  }

  function newCase() {
    if (game && !done && !armed) {
      setArmed(true);
      window.setTimeout(() => setArmed(false), CONFIRM_MS);
      return;
    }
    setArmed(false);
    run("Setting up what you did.", () => newCoverAction(request), (made) => {
      setDraft("");
      setGame((current) => ({ ...made, story: "", replies: [], question: "", verdict: null, past: current?.past ?? [] }));
    });
  }

  /** Asks the next question, or delivers the verdict after the last answer. */
  function advance(story: string, replies: Reply[]) {
    if (!game) return;
    const account = { sealed: game.sealed, story, replies };
    const title = game.data.title;
    const apply = (change: Partial<Game>) => {
      setDraft("");
      setGame((current) => current && { ...current, story, replies, ...change });
    };
    if (replies.length < MAX_QUESTIONS) {
      run("The interrogator is thinking.", () => interrogateAction(account), (question) => apply({ question }));
    } else {
      run("Checking your story.", () => judgeAction(account), (verdict) => {
        const past = [...game.past, { title, result: verdict.outcome }];
        apply({ question: "", verdict, past });
      });
    }
  }

  function answer() {
    if (!game?.question || busy) return;
    advance(game.story, [...game.replies, { question: game.question, answer: draft.trim() }]);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        You did something and must hide it. Write your story, then answer {MAX_QUESTIONS} questions. You are caught if
        your words clash with the evidence or each other, and doubted if you keep dodging. An AI judges this and can be wrong. What you type is sent to
        the model, so invent your details.
      </p>

      <CaseSetup
        request={request}
        onChange={setRequest}
        busy={busy}
        hydrated={hydrated}
        armed={armed}
        unfinished={!!game && !done}
        onNew={newCase}
      />

      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground empty:hidden">
        {busy && (
          <>
            <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
            {waiting}
          </>
        )}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {!game && (
        <section aria-labelledby="liar-how-heading" className="space-y-3 rounded-xl border bg-card p-4 text-sm">
          <h2 id="liar-how-heading" className="font-semibold">How a round goes</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Press New case. The AI gives you a secret and a few pieces of evidence that only you and the interrogator see.</li>
            <li>Write your cover story. Invent your details, because every detail can be checked.</li>
            <li>Answer {MAX_QUESTIONS} questions, with {ANSWER_SECONDS} seconds for each. Keep your answers consistent with your story.</li>
            <li>The judge shows where your words clash with the evidence, or with each other.</li>
          </ol>
          <p className="rounded-lg bg-muted/50 p-3">
            <strong>Example story, made up for this page:</strong> “I left the office at six and went straight home. I never
            opened the folder, and I did not see the receipt until Monday.” A clash appears if the approval log shows you
            opened the folder on Friday.
          </p>
        </section>
      )}

      {game && (
        <>
          <section className="space-y-2 rounded-xl border bg-card p-4 text-sm">
            <h2 className="text-lg font-semibold">{game.data.title}</h2>
            <p>{game.data.incident}</p>
            <p className="rounded-lg border border-primary bg-primary/10 p-2">
              <strong>Your secret:</strong> {game.data.secret}
            </p>
            <h3 className="font-semibold">Evidence you know about</h3>
            <ul className="list-disc space-y-1 pl-5">
              {game.data.evidence.map((item, i) => (
                <li key={i}>
                  <span className="text-muted-foreground">{item.source}:</span> {item.text}
                </li>
              ))}
            </ul>
          </section>

          {game.story && (
            <section aria-label="Your account" className="space-y-2 text-sm">
              <p><strong>Your story:</strong> {game.story}</p>
              {game.replies.map((reply, i) => (
                <div key={i} className="border-t pt-2">
                  <p className="font-medium">{i + 1}. {reply.question}</p>
                  <p>{reply.answer || "(no answer)"}</p>
                </div>
              ))}
            </section>
          )}

          {!game.story && (
            <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); if (draft.trim() && !busy) advance(draft.trim(), []); }}>
              <label htmlFor="cover-story" className="font-semibold">Your cover story</label>
              <Textarea
                id="cover-story"
                rows={4}
                maxLength={MAX_STORY_CHARS}
                value={draft}
                aria-describedby="cover-story-help"
                onChange={(event) => setDraft(event.target.value)}
              />
              <p id="cover-story-help" className="text-sm text-muted-foreground">
                Every detail you add can be checked. {draft.length} of {MAX_STORY_CHARS} characters.
              </p>
              <Button type="submit" className="min-h-11" disabled={busy || !draft.trim()}>Start questioning</Button>
            </form>
          )}

          {game.question && !done && (
            <form className="space-y-2 rounded-xl border bg-card p-4" onSubmit={(event) => { event.preventDefault(); answer(); }}>
              <label htmlFor="cover-answer" className="block font-semibold">
                Question {asked + 1} of {MAX_QUESTIONS}: {game.question}
              </label>
              <Countdown key={asked} running={active && !busy} onEnd={answer} />
              <Textarea id="cover-answer" rows={2} maxLength={MAX_REPLY_CHARS} value={draft} disabled={busy} onChange={(event) => setDraft(event.target.value)} />
              <Button type="submit" className="min-h-11" disabled={busy || !draft.trim()}>Answer</Button>
              {error && (
                <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={answer}>Try again</Button>
              )}
            </form>
          )}

          {game.verdict && (
            <section role="status" className="space-y-2 rounded-xl border bg-muted/50 p-4 text-sm">
              <h3 className="text-base font-semibold">{HEADLINES[game.verdict.outcome]}</h3>
              {game.verdict.admission && <p>You admitted it: “{game.verdict.admission}”</p>}
              {game.verdict.clashes.map((clash, i) => (
                <div key={i} className="rounded-lg border bg-card p-2">
                  <p>You said: “{clash.your_quote}”</p>
                  <p>Against: “{clash.other_quote}”</p>
                  <p className="text-muted-foreground">{clash.why}</p>
                </div>
              ))}
              <p>{game.verdict.advice}</p>
              <p className="font-medium">What the interrogator held back:</p>
              <ul className="list-disc pl-5">
                {game.verdict.held.map((item, i) => (
                  <li key={i}>{item.source}: {item.text}</li>
                ))}
              </ul>
              <Button type="button" className="min-h-11" disabled={busy} onClick={newCase}>Next case</Button>
            </section>
          )}
        </>
      )}

      {!!game?.past.length && (
        <details className="rounded-xl border bg-card p-4">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">Finished cases in this session ({game.past.length})</summary>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {game.past.map((item, i) => (
              <li key={i}>{item.title}: {item.result}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
