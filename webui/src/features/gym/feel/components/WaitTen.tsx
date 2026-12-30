"use client";

/** Park an angry reply or an urge for ten minutes, then decide. The words stay in this tab and are never sent. */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/features/common/components/page-header";
import { recordDrillAction, saveMomentAction } from "../actions/inner";
import { suggestsDanger } from "../lib/safety";
import { formatClock, outcomeOf, parseWaitRecord, phaseOf, secondsLeft, WAIT_SECONDS, type WaitChoice } from "../lib/wait";
import { readWaitRaw, subscribeWait, writeWait } from "../lib/wait-store";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { PracticeLine, SafetyNote } from "./SafetyNote";
import { TwoMinutes } from "./TwoMinutes";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: two columns on desktop (the words on the left, the clock and choices on the right), the parked words stay on screen while waiting, the wait survives a reload in this tab, an optional 1 to 5 strength before and after, and a "Start a new wait" step after a choice.

const STRENGTH = [1, 2, 3, 4, 5] as const;
const CHOICES: readonly { id: WaitChoice; label: string; said: string }[] = [
  { id: "send", label: "Do it calmly", said: "Read it once more, then go ahead in your own words." },
  { id: "change", label: "Change it", said: "Edit what you parked, then park it again if you still want to wait." },
  { id: "drop", label: "Let it go", said: "Let it go. That was a choice, not a loss." },
];

export function WaitTen() {
  const raw = useSyncExternalStore(subscribeWait, readWaitRaw, () => null);
  const record = useMemo(() => parseWaitRecord(raw), [raw]);
  // 0 until the first tick, so the clock is read only after the page has loaded (no server/client mismatch).
  const [now, setNow] = useState(0);
  const [draft, setDraft] = useState("");
  const [draftBefore, setDraftBefore] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const phase = phaseOf(record, now);
  const left = record ? secondsLeft(record.endAt, now) : WAIT_SECONDS;
  const parked = record?.text ?? "";
  const words = phase === "write" ? draft : parked;
  const danger = suggestsDanger(words);
  const elapsedPct = ((WAIT_SECONDS - left) / WAIT_SECONDS) * 100;
  const doneMessage = CHOICES.find((item) => item.id === record?.choice)?.said ?? notice;

  useEffect(() => {
    if (phase !== "waiting") return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [phase]);

  function park() {
    const start = Date.now();
    setNow(start);
    setNotice(null);
    writeWait({ text: draft, endAt: start + WAIT_SECONDS * 1000, before: draftBefore, after: null, choice: null });
  }

  // Stopping early brings the words back to the box, so nothing typed is lost.
  function stopWaiting() {
    if (!record) return;
    setDraft(record.text);
    setDraftBefore(record.before);
    writeWait(null);
  }

  function rateNow(value: number) {
    if (record) writeWait({ ...record, after: value });
  }

  function choose(next: WaitChoice) {
    if (!record) return;
    const outcome = outcomeOf(next, record.before, record.after);
    const save: Promise<unknown> = outcome.kind === "moment"
      ? saveMomentAction({ family: null, action: "wait", change: outcome.change, before: outcome.before, after: outcome.after })
      : recordDrillAction("wait");
    void save.catch(() => {});
    if (next === "change") {
      setDraft(record.text);
      setDraftBefore(record.before);
      writeWait(null);
      setNotice(CHOICES.find((item) => item.id === "change")?.said ?? null);
      return;
    }
    writeWait({ ...record, choice: next });
  }

  function startOver() {
    writeWait(null);
    setDraft("");
    setDraftBefore(null);
    setNotice(null);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <BackToFeel />
      <PageHeader icon={Hourglass} title="Wait ten minutes" description="For an angry reply or an urge. Park it, wait, then decide." />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5" aria-label="Your words">
          {phase === "write" && (
            <>
              <label className="block space-y-1 text-sm font-medium">
                What do you want to say or do? <span className="font-normal text-muted-foreground">(optional)</span>
                <Textarea
                  value={draft}
                  maxLength={2000}
                  placeholder="For example: “I will tell him he never listens, and I am done with him.”"
                  onChange={(event) => setDraft(event.target.value)}
                  className="min-h-28 text-base"
                />
              </label>
              <p className="text-xs text-muted-foreground">Kept only in this browser tab until you choose. Not saved to your account and not sent to any model.</p>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">How strong is the urge now? <span className="font-normal text-muted-foreground">(optional: 1 mild, 5 very strong)</span></legend>
                <div className="flex flex-wrap gap-2">
                  {STRENGTH.map((value) => (
                    <Chip key={value} name="before" label={String(value)} checked={draftBefore === value} onChange={() => setDraftBefore(value)} />
                  ))}
                </div>
              </fieldset>
              <Button className="h-11 w-full sm:w-auto" onClick={park}>Park it for 10 minutes</Button>
            </>
          )}

          {phase !== "write" && (
            <div className="space-y-3">
              <p className="text-sm font-medium">You parked</p>
              {parked ? (
                <blockquote className="whitespace-pre-wrap break-words rounded-lg border-l-4 border-primary bg-muted/50 p-3 text-sm">{parked}</blockquote>
              ) : (
                <p className="text-sm text-muted-foreground">Nothing was written. You can still wait, or let it go.</p>
              )}
              {record?.before && <p className="text-sm text-muted-foreground">Strength before waiting: {record.before} of 5.</p>}
              {phase === "waiting" && (
                <Button variant="ghost" className="h-11" onClick={stopWaiting}>Stop waiting and edit</Button>
              )}
            </div>
          )}

          {danger && <SafetyNote />}
        </section>

        <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-5" aria-label="Clock and choices">
          {phase === "write" && (
            <div className="space-y-3">
              <h2 className="text-base font-semibold">How it works</h2>
              <ol className="list-decimal space-y-2 pl-5 text-sm">
                <li>Park the words. They stay on this screen for ten minutes.</li>
                <li>Use the two-minute steps while you wait, if they help.</li>
                <li>Then choose: do it calmly, change it, or let it go.</li>
              </ol>
              {notice && <p role="status" className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">{notice}</p>}
            </div>
          )}

          {phase === "waiting" && (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-muted-foreground">Time left</span>
                <span className="text-3xl font-semibold tabular-nums">{formatClock(left)}</span>
              </div>
              <div
                role="progressbar"
                aria-label="Time left"
                aria-valuemin={0}
                aria-valuemax={WAIT_SECONDS}
                aria-valuenow={WAIT_SECONDS - left}
                aria-valuetext={`${formatClock(left)} left`}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${elapsedPct}%` }} />
              </div>
              <p className="text-sm text-muted-foreground">The words cool while the bar fills. Nothing is sent.</p>
              <TwoMinutes action="wait" />
            </div>
          )}

          {phase === "done" && record && (
            <div className="space-y-5">
              {record.choice === null ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">How strong is it now? <span className="font-normal text-muted-foreground">(optional: 1 mild, 5 very strong)</span></legend>
                  <div className="flex flex-wrap gap-2">
                    {STRENGTH.map((value) => (
                      <Chip key={value} name="after" label={String(value)} checked={record.after === value} onChange={() => rateNow(value)} />
                    ))}
                  </div>
                </fieldset>
              ) : (
                <p className="text-sm text-muted-foreground">How strong it was now: {record.after ? `${record.after} of 5` : "not rated"}.</p>
              )}
              <fieldset className="space-y-2" disabled={record.choice !== null}>
                <legend className="mb-2 font-medium">Ten minutes are up. What now?</legend>
                <div className="flex flex-wrap gap-2">
                  {CHOICES.map((item) => (
                    <Chip key={item.id} name="choice" label={item.label} checked={record.choice === item.id} onChange={() => choose(item.id)} />
                  ))}
                </div>
              </fieldset>
              <p role="status" className="min-h-5 text-sm">{doneMessage}</p>
              {record.choice !== null && (
                <Button variant="outline" className="h-11 w-full sm:w-auto" onClick={startOver}>Start a new wait</Button>
              )}
            </div>
          )}
        </section>
      </div>

      <PracticeLine />
    </div>
  );
}
