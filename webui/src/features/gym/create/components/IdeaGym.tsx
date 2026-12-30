"use client";
/** Idea Gym: choose a question, list ideas against a countdown, then pick one and make it better. */
import { useEffect, useState, useTransition } from "react";
import { RefreshCw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FeaturePage } from "@/features/common/components/feature-page";
import { LIMITS } from "../../types";
import { useStoredText } from "../../components/useStoredText";
import { createExercises } from "../exercises";
import { addIdea, emptyRound, formatRound, formatTime, MAX_IDEA_LENGTH, MAX_IDEAS, parseRound, TIMER_MINUTES, type Round } from "../lib/ideas";
import { addTryAction, newQuestionAction } from "../actions";
import { SavePanel } from "./SavePanel";
import { ScreenHeader } from "./ScreenHeader";
import { useSaveAttempt } from "./useSaveAttempt";

const ID = "create-idea-gym";
const TOPICS = createExercises.find((exercise) => exercise.id === ID)!.starters;
const NUDGES = ["What would a child suggest?", "What if it had to be free?", "Do the opposite.", "Borrow a trick from nature.", "Make it tiny. Make it huge."];
const focusOnMount = (element: HTMLElement | null) => element?.focus();

export function IdeaGym() {
  const [stored, setStored] = useStoredText("gym.create.ideagym");
  const round = parseRound(stored);
  const update = (change: Partial<Round>) => setStored(JSON.stringify({ ...round, ...change }));
  const saver = useSaveAttempt(ID);
  const [idea, setIdea] = useState("");
  const [removed, setRemoved] = useState("");
  const [now, setNow] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [kinds, setKinds] = useState("");
  // The question before the last AI change, so "Put it back" can restore it. Not saved.
  const [undoTopic, setUndoTopic] = useState<string | null>(null);
  const [fromAi, setFromAi] = useState(false);
  const [aiError, setAiError] = useState("");
  const [askingAi, startAi] = useTransition();
  const [tried, setTried] = useState("");
  const [tryError, setTryError] = useState("");
  const [addingTry, startTry] = useTransition();

  const { step, ideas, endsAt } = round;
  const topic = round.topic || TOPICS[0];
  const timeUp = endsAt > 0 && now >= endsAt;

  useEffect(() => {
    if (step !== "list" || !endsAt) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= endsAt) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [step, endsAt]);

  const start = () => {
    const time = Date.now();
    setNow(time);
    update({ step: "list", topic, endsAt: round.minutes ? time + round.minutes * 60_000 : 0 });
  };

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    const next = addIdea(ideas, idea);
    if (next !== ideas) update({ ideas: next });
    // Keep the text when the list is full, so nothing typed is lost.
    if (ideas.length < MAX_IDEAS) setIdea("");
  };

  const restart = () => {
    setStored(JSON.stringify({ ...emptyRound, minutes: round.minutes, topic: TOPICS[(TOPICS.indexOf(topic) + 1) % TOPICS.length] }));
    saver.reset();
    setIdea("");
    setRemoved("");
    setConfirmClear(false);
    setKinds("");
    setUndoTopic(null);
    setFromAi(false);
    setAiError("");
    setTried("");
    setTryError("");
  };

  const askAi = () => {
    setAiError("");
    const before = round.topic;
    startAi(async () => {
      try {
        const result = await newQuestionAction(topic);
        if (!result.ok) return setAiError(result.error);
        setUndoTopic(before);
        setFromAi(true);
        update({ topic: result.data });
      } catch {
        setAiError("Could not write a question. Your current question is kept.");
      }
    });
  };

  const addTry = () => {
    setTryError("");
    const best = round.best;
    startTry(async () => {
      const result = await addTryAction(best).catch(() => ({ ok: false }));
      if (result.ok) setTried(best);
      else setTryError("Could not add it. Try again.");
    });
  };

  return (
    <FeaturePage
      header={<ScreenHeader title="Idea Gym" blurb="List lots of ideas first. Judge them later." />}
      asideLabel="If you run dry"
      aside={
        step === "pick" ? undefined : (
          <div className="space-y-2 rounded-xl border bg-card p-4">
            <h2 className="font-semibold">If you run dry</h2>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {NUDGES.map((nudge) => (
                <li key={nudge}>{nudge}</li>
              ))}
            </ul>
          </div>
        )
      }
    >
      {step === "setup" && (
        <div className="space-y-4">
          <label className="block space-y-1 text-sm font-medium">
            Your question (change it to anything you like)
            {/* The starter shows as a placeholder, so clearing the box leaves it empty instead of refilling it. */}
            <Textarea
              value={round.topic}
              placeholder={TOPICS[0]}
              disabled={askingAi}
              maxLength={LIMITS.prompt}
              onChange={(e) => {
                setFromAi(false);
                update({ topic: e.target.value });
              }}
              className="text-base"
            />
          </label>
          {fromAi && <p className="text-sm text-muted-foreground">Written by AI. Edit it if you like.</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-11" disabled={askingAi} onClick={() => update({ topic: TOPICS[(TOPICS.indexOf(topic) + 1) % TOPICS.length] })}>
              <RefreshCw aria-hidden="true" /> Another question
            </Button>
            <Button variant="outline" className="h-11" disabled={askingAi} onClick={askAi}>
              <Sparkles aria-hidden="true" /> {askingAi ? "Writing a question…" : "New question with AI"}
            </Button>
            {undoTopic !== null && !askingAi && (
              <Button
                variant="link"
                className="h-11"
                onClick={() => {
                  update({ topic: undoTopic });
                  setUndoTopic(null);
                  setFromAi(false);
                }}
              >
                Put my last question back
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">“New question with AI” sends your current question to your AI model.</p>
          {aiError && <p role="alert" className="text-sm text-destructive">{aiError}</p>}
          <fieldset className="space-y-1">
            <legend className="text-sm font-medium">Timer</legend>
            <div className="flex flex-wrap gap-2 pt-1">
              {TIMER_MINUTES.map((minutes) => (
                <label key={minutes} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 text-sm has-checked:border-primary has-checked:bg-accent">
                  <input type="radio" name="minutes" checked={round.minutes === minutes} onChange={() => update({ minutes })} className="accent-primary" />
                  {minutes ? `${minutes} min` : "No timer"}
                </label>
              ))}
            </div>
          </fieldset>
          <Button className="h-11 w-full sm:w-auto sm:px-8" onClick={start}>
            Start
          </Button>
        </div>
      )}

      {step === "list" && (
        <div className="space-y-4">
            <p className="whitespace-pre-wrap rounded-xl border bg-card p-4 font-medium">{topic}</p>
            <div className="flex items-center justify-between gap-2">
              <p className="text-lg font-semibold tabular-nums">
                {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
              </p>
              {endsAt > 0 && now > 0 && (
                <p role="timer" aria-label="Time left" className="text-lg font-semibold tabular-nums">
                  {formatTime(endsAt - now)}
                </p>
              )}
            </div>
            <p role="status" className="text-sm text-muted-foreground">
              {timeUp ? "Time is up. Add more if you like, or pick your best." : ideas.length >= MAX_IDEAS ? "Your list is full. Pick your best." : ""}
            </p>
            <form onSubmit={add} className="flex gap-2">
              <Input
                autoFocus
                aria-label="New idea"
                value={idea}
                maxLength={MAX_IDEA_LENGTH}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Type an idea, press Enter"
                enterKeyHint="send"
                className="h-11 md:h-11"
              />
              <Button type="submit" variant="outline" className="h-11 sm:h-11" disabled={!idea.trim() || ideas.length >= MAX_IDEAS}>
                Add
              </Button>
            </form>
            <Button className="h-11 w-full sm:w-auto" disabled={ideas.length === 0} onClick={() => update({ step: "pick" })}>
              Pick my best
            </Button>
            {removed && (
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                Removed “{removed}”.
                <Button
                  variant="link"
                  className="h-11"
                  onClick={() => {
                    update({ ideas: addIdea(ideas, removed) });
                    setRemoved("");
                  }}
                >
                  Undo
                </Button>
              </p>
            )}
            {ideas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Your ideas appear here. Silly ones count too. For example: “a bench that doubles as a bookshelf”.</p>
            ) : (
              <ul aria-label="Your ideas" className="space-y-2">
                {ideas.map((item) => (
                  <li key={item} className="flex items-center gap-2 rounded-lg border bg-card pl-3">
                    <span className="min-w-0 flex-1 break-words py-2">{item}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={`Remove ${item}`}
                      onClick={() => {
                        update({ ideas: ideas.filter((other) => other !== item), best: round.best === item ? "" : round.best });
                        setRemoved(item);
                      }}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      )}

      {step === "pick" && (
        <div className="space-y-4">
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">{topic}</p>
          <fieldset className="space-y-2" disabled={saver.pending}>
            <legend ref={focusOnMount} tabIndex={-1} className="text-lg font-semibold outline-none">
              Which one do you like best?
            </legend>
            <div className="max-h-72 space-y-2 overflow-y-auto p-1">
              {ideas.map((item) => (
                <label key={item} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-card px-3 py-2 has-checked:border-primary has-checked:bg-accent">
                  <input type="radio" name="best" checked={round.best === item} onChange={() => update({ best: item })} className="shrink-0 accent-primary" />
                  <span className="min-w-0 break-words">{item}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-1 text-sm font-medium">
            Make it better (optional)
            <Textarea
              value={round.improved}
              maxLength={LIMITS.response}
              onChange={(e) => update({ improved: e.target.value })}
              placeholder="Who is it for? What would make it easier or more fun? What is the first step?"
              className="min-h-32 text-base"
            />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            How many different kinds of ideas are on your list? (optional)
            <Input type="number" inputMode="numeric" min={1} max={ideas.length} value={kinds} onChange={(e) => setKinds(e.target.value)} className="h-11 w-28 text-base" />
          </label>
          {!round.best && <p className="text-sm text-muted-foreground">Choose one idea to continue.</p>}
          <SavePanel saver={saver} exerciseId={ID} disabled={!round.best} onSave={(useAi) => saver.save(topic, formatRound(round), useAi, { ideas: ideas.length, kinds: Math.min(ideas.length, Math.max(0, Math.floor(Number(kinds) || 0))) })} />
          <div className="space-y-2">
            <Button
              variant="outline"
              className="h-11"
              disabled={!round.best || addingTry || tried === round.best}
              onClick={addTry}
            >
              {tried === round.best && round.best ? "Added to Try it this week" : "Add to Try it this week"}
            </Button>
            <p className="text-xs text-muted-foreground">Puts this idea on your Create page, so you can test a small version this week.</p>
            {tryError && <p role="alert" className="text-sm text-destructive">{tryError}</p>}
          </div>
          <div className="flex flex-wrap gap-2 border-t pt-4">
            <Button variant="outline" className="h-11" disabled={saver.pending} onClick={() => update({ step: "list", endsAt: 0 })}>
              Back to my list
            </Button>
            <Button
              variant="ghost"
              className="h-11"
              disabled={saver.pending}
              onClick={() => (saver.attempt || confirmClear ? restart() : setConfirmClear(true))}
            >
              {!saver.attempt && confirmClear ? `Tap again to clear this round` : "Start a new round"}
            </Button>
          </div>
        </div>
      )}
    </FeaturePage>
  );
}
