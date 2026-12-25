"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionResult, PackId } from "../../types";
import { aiStepsAction, markDoneAction, tickCheckpointAction } from "../actions";
import type { Phase } from "../lib/content";
import { studyLinks } from "../lib/links";
import type { LogOutcome } from "../lib/log-entry";
import { buildSession, sessionKey, type Body } from "../lib/plan";
import { MINUTE_CHOICES, type Minutes, type SavedSteps } from "../types";

export interface SessionInput {
  pathId: string;
  pack: PackId;
  safety: string;
  /** Null when every checkpoint in the stage is ticked, or there are none. */
  checkpoint: { id: string; text: string } | null;
  hasCheckpoints: boolean;
  phase: Phase;
  body: Body;
  today: string;
  defaultMinutes: Minutes;
  doneToday: boolean;
  trainedToday: boolean;
  detail: SavedSteps | null;
}

const CARD = "rounded-xl border bg-card p-4 sm:p-6";

const LOG_TEXT: Record<LogOutcome, string> = {
  added: "Added to your practice log, so it counts towards your streak.",
  already: "Your practice log already has this session.",
  full: "Your practice log is full, so this was not added. Delete old sessions there first.",
  "no-subject": "Not added to the practice log. Choose a master subject on the Learning page to count sessions.",
  failed: "Your session is saved, but the practice log could not be updated.",
  removed: "Also removed from your practice log.",
  kept: "Your practice log was not changed.",
};

export function TodaySession(props: SessionInput) {
  const { pathId, pack, checkpoint, body, today, doneToday } = props;
  const [minutes, setMinutes] = useState<Minutes>(props.defaultMinutes);
  const [full, setFull] = useState(false);
  const [written, setWritten] = useState<SavedSteps | null>(props.detail);
  const [ticked, setTicked] = useState<{ pathId: string; checkpointId: string; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [logged, setLogged] = useState<{ checkpointId: string; outcome: LogOutcome } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [writing, startWriting] = useTransition();

  const run = <T,>(start: typeof startSaving, action: () => Promise<ActionResult<T>>, then?: (data: T) => void) => {
    setError(null);
    start(async () => {
      try {
        const result = await action();
        if (result.ok) then?.(result.data);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Check your connection and try again.");
      }
    });
  };

  const tickedNotice = ticked && ticked.pathId === pathId && (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted p-3 text-sm">
      <span className="min-w-0 break-words">Ticked: {ticked.text}</span>
      <Button
        variant="outline"
        className="min-h-11"
        disabled={saving}
        onClick={() =>
          run(startSaving, () => tickCheckpointAction({ pathId, checkpointId: ticked.checkpointId, done: false }), () => setTicked(null))
        }
      >
        Undo
      </Button>
    </div>
  );
  const errorNotice = error && (
    <p role="alert" className="text-sm text-destructive">{error}</p>
  );

  if (!checkpoint) {
    return (
      <div className="space-y-3">
        {tickedNotice}
        <section className={`${CARD} space-y-3`}>
          <h2 className="text-lg font-semibold">
            {props.hasCheckpoints ? "You have ticked everything in this stage" : "This stage needs checkpoints"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {props.hasCheckpoints
              ? "Open your path map to choose your next stage."
              : "A checkpoint is one thing you want to be able to do. Add some on your path map and your session appears here."}
          </p>
          <Button asChild size="lg" className="min-h-11">
            <Link href="/path/map">Open path map</Link>
          </Button>
          {errorNotice}
        </section>
      </div>
    );
  }

  const level = full && body.level === "easy" ? "normal" : body.level;
  const session = buildSession({ pack, phase: props.phase, topic: checkpoint.text, minutes, level });
  const key = sessionKey(today, checkpoint.id, session);
  const detail = written?.key === key ? written : null;
  const mark = (done: boolean) =>
    run(
      startSaving,
      () => markDoneAction({ pathId, checkpointId: checkpoint.id, minutes: session.minutes, done }),
      (data) => setLogged({ checkpointId: checkpoint.id, outcome: data.log }),
    );
  const logOutcome = logged?.checkpointId === checkpoint.id ? logged.outcome : null;
  const logNotice = logOutcome && (
    <div role="status" className="flex flex-wrap items-center gap-x-3 text-sm">
      <span>{LOG_TEXT[logOutcome]}</span>
      {logOutcome === "failed" && doneToday ? (
        <Button variant="outline" className="min-h-11" disabled={saving} onClick={() => mark(true)}>
          Try adding it again
        </Button>
      ) : (
        <Link href="/practice/practice-log" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Open practice log
        </Link>
      )}
    </div>
  );

  return (
    <div className="space-y-3">
      {tickedNotice}

      {(body.level === "easy" || body.level === "rest") && (
        <div className="space-y-2 rounded-xl border bg-muted p-3 text-sm">
          <p role="status">
            <strong>{level === "rest" ? "Rest today." : level === "easy" ? "Go easy today." : "Full session chosen."}</strong>{" "}
            From your body check, {body.reasons.join(" and ") || "today looks harder than usual"}.
            {body.pain && " Get pain checked by a doctor or health professional, especially if it is strong or does not go away."}
          </p>
          {body.level === "easy" && (
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="checkbox" className="size-5 accent-primary" checked={full} onChange={(event) => setFull(event.target.checked)} />
              I feel fine, show the full session
            </label>
          )}
        </div>
      )}

      <section aria-labelledby="today-session" className={`${CARD} space-y-4`}>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">
            {props.trainedToday && !doneToday ? "You already trained today. This is here if you want more." : "Today's session"}
          </p>
          <h2 id="today-session" className="text-xl font-semibold break-words">{checkpoint.text}</h2>
          <p className="text-sm text-muted-foreground">{session.name} · about {session.minutes} minutes</p>
        </div>

        {level !== "rest" && (
          <fieldset>
            <legend className="mb-1 text-sm font-medium">How much time do you have?</legend>
            <div className="flex flex-wrap gap-2">
              {MINUTE_CHOICES.map((choice) => (
                <label
                  key={choice}
                  className="flex min-h-11 min-w-20 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                >
                  <input type="radio" name="minutes" className="sr-only" checked={minutes === choice} onChange={() => setMinutes(choice)} />
                  {choice} min
                </label>
              ))}
            </div>
            {level === "easy" && minutes > session.minutes && (
              <p className="mt-1 text-sm text-muted-foreground">Kept to {session.minutes} minutes because today is an easy day.</p>
            )}
          </fieldset>
        )}

        <ol className="space-y-3">
          {session.blocks.map((block, index) => (
            <li key={block.title} className="flex gap-3">
              <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="font-medium">
                  {block.title} <span className="font-normal text-muted-foreground">· {block.minutes} min</span>
                </p>
                <p className="text-sm text-muted-foreground">{block.how}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button asChild size="lg" variant={doneToday ? "outline" : "default"} className="min-h-11">
            <Link href={session.tool.href}>
              Start: {session.tool.label}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="min-h-11"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(checkpoint.text);
                setCopied(true);
              } catch {
                setError("Could not copy. Select the title and copy it yourself.");
              }
            }}
          >
            <Copy aria-hidden="true" />
            {copied ? "Topic copied" : "Copy topic"}
          </Button>
          {!doneToday && (
            <Button size="lg" variant="outline" className="min-h-11" disabled={saving} onClick={() => mark(true)}>
              {saving ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Check aria-hidden="true" />}
              {saving ? "Saving..." : "Mark done"}
            </Button>
          )}
        </div>

        <nav aria-label="Help with this checkpoint" className="space-y-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {studyLinks(checkpoint.text).map((link) => (
              <Button key={link.label} asChild variant="outline" className="min-h-11">
                <Link href={link.href}>{link.label}</Link>
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">Opens with this topic filled in. Nothing is sent to the AI until you ask.</p>
        </nav>

        {logNotice}
        {doneToday && (
          <div role="status" className="space-y-3 rounded-lg border bg-muted p-3">
            <p className="font-medium">Done for today. Well done for showing up.</p>
            <p className="text-sm text-muted-foreground">
              Can you now do this on your own? If yes, tick it and the next one comes up. If not yet, that is normal.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                className="min-h-11"
                disabled={saving}
                onClick={() =>
                  run(
                    startSaving,
                    () => tickCheckpointAction({ pathId, checkpointId: checkpoint.id, done: true }),
                    () => setTicked({ pathId, checkpointId: checkpoint.id, text: checkpoint.text }),
                  )
                }
              >
                Yes, tick the checkpoint
              </Button>
              <Button variant="ghost" className="min-h-11" disabled={saving} onClick={() => mark(false)}>
                Undo done
              </Button>
            </div>
          </div>
        )}
        {errorNotice}
        <p className="text-sm text-muted-foreground">{props.safety}</p>
      </section>

      <section aria-labelledby="today-ai" className={`${CARD} space-y-3`}>
        <h2 id="today-ai" className="font-semibold">Want more detail?</h2>
        {detail && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Made by AI. It can be wrong, so check anything important.</p>
            <ol className="list-decimal space-y-2 pl-5">
              {detail.steps.map((step, index) => (
                <li key={index} className="break-words">
                  <p className="font-medium">{step.title} <span className="font-normal text-muted-foreground">· {step.time}</span></p>
                  <p className="text-sm">{step.how}</p>
                </li>
              ))}
            </ol>
            {detail.watchOut && <p className="text-sm break-words"><strong>Watch out:</strong> {detail.watchOut}</p>}
            <p className="text-sm text-muted-foreground">{props.safety}</p>
          </div>
        )}
        <Button
          variant="outline"
          size="lg"
          className="min-h-11"
          disabled={writing}
          onClick={() => run(startWriting, () => aiStepsAction({ minutes, full }), setWritten)}
        >
          {writing ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          {writing ? "Writing your steps..." : detail ? "Write them again" : "Ask AI for detailed steps"}
        </Button>
        <p role="status" className="sr-only">{writing ? "Writing your steps" : detail ? "Detailed steps ready" : ""}</p>
        <p className="text-sm text-muted-foreground">
          Sends your goal, field, stage, this checkpoint, the session outline and pace to the AI. Your body notes are not sent.
        </p>
      </section>
    </div>
  );
}
