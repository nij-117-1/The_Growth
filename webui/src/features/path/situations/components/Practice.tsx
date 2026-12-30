"use client";

/** One practice: read the brief, talk for a few turns, get short feedback. */
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState, LoadingState } from "@/features/common/components/states";
import { SafetyNote } from "@/features/gym/feel/components/SafetyNote";
import { suggestsDanger } from "@/features/gym/feel/lib/safety";
import { PACKS, type PackId } from "../../types";
import { feedbackAction, replyAction } from "../actions";
import type { Scenario } from "../scenarios";
import { OWN_ID, SITUATION_LIMITS, type FeedbackResult, type SavedFeedback, type TalkMessage } from "../types";
import { CopyLine } from "./CopyLine";
import { FeedbackText } from "./FeedbackText";

interface PracticeProps {
  pack: PackId;
  /** Null for a situation the person describes. */
  scenario: Scenario | null;
  field: string;
  /** The one thing to change from the last saved feedback for this situation, if any. */
  lastNote?: string;
  onBack: () => void;
  onSaved: (item: SavedFeedback) => void;
}

type Step = "reply" | "finish";

export function Practice({ pack, scenario, field, lastNote, onBack, onSaved }: PracticeProps) {
  const [who, setWho] = useState("");
  const [detail, setDetail] = useState("");
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<TalkMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<FeedbackResult | null>(null);
  const [concern, setConcern] = useState(false);
  const [error, setError] = useState("");
  const [failedStep, setFailedStep] = useState<Step | null>(null);
  const [busy, setBusy] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const feedbackHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), []);
  useEffect(() => feedbackHeading.current?.focus(), [result]);

  const role = scenario ? "The other person" : who.trim() || "The other person";
  const turns = messages.filter((m) => m.from === "you").length;
  const full = turns >= SITUATION_LIMITS.turns;
  const danger =
    concern || suggestsDanger([who, detail, draft, ...messages.filter((m) => m.from === "you").map((m) => m.text)].join("\n"));
  const talk = { pack, scenarioId: scenario?.id ?? OWN_ID, who: scenario ? "" : who, detail };

  /** `work` returns an error message to show, or null when it worked. */
  const run = (label: string, step: Step, work: () => Promise<string | null>) => {
    setError("");
    setFailedStep(null);
    setBusy(label);
    startTransition(async () => {
      let problem: string | null;
      try {
        problem = await work();
      } catch {
        problem = "Something went wrong. Your text is kept.";
      }
      if (problem) {
        setError(problem);
        setFailedStep(step);
      }
    });
  };

  const send = () => {
    if (pending || !draft.trim()) return;
    run("Waiting for a reply…", "reply", async () => {
      const next: TalkMessage[] = [...messages, { from: "you", text: draft.trim() }];
      const answer = await replyAction({ ...talk, messages: next });
      if (!answer.ok) return answer.error;
      setMessages([...next, { from: "them", text: answer.data.reply }]);
      setDraft("");
      if (answer.data.safetyConcern) setConcern(true);
      return null;
    });
  };

  const finish = () =>
    run("Writing your feedback…", "finish", async () => {
      const answer = await feedbackAction({ ...talk, messages });
      if (!answer.ok) return answer.error;
      setResult(answer.data);
      if (answer.data.safetyConcern) setConcern(true);
      if (answer.data.saved) onSaved(answer.data.saved);
      return null;
    });

  const retry = () => (failedStep === "finish" ? finish() : send());

  const back = () => {
    if (messages.length > 0 && !result && !leaving) return setLeaving(true);
    onBack();
  };

  const again = () => {
    setMessages([]);
    setDraft("");
    setResult(null);
    setConcern(false);
    setError("");
    setFailedStep(null);
    setLeaving(false);
  };

  const conversation: TalkMessage[] = scenario ? [{ from: "them", text: scenario.opening }, ...messages] : messages;
  const canStart = scenario !== null || (who.trim() !== "" && detail.trim() !== "");

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <Button type="button" variant={leaving ? "destructive" : "ghost"} className="h-11" onClick={back} onBlur={() => setLeaving(false)} disabled={pending}>
        <ArrowLeft aria-hidden="true" />
        {leaving ? "Tap again to leave and lose this chat" : "All situations"}
      </Button>

      <header className="space-y-1">
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
          {scenario?.title ?? "Your own situation"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {scenario?.goal ?? "Say who is there and what is happening. You speak first."} The AI plays the other person.
        </p>
      </header>

      {lastNote && !started && (
        <p className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm break-words">
          <span className="font-medium">Last time, one thing to change: </span>
          {lastNote}
        </p>
      )}

      <div className="rounded-lg border bg-muted p-3 text-sm">
        <p>{PACKS[pack].safety}</p>
        <p className="font-medium">
          {pack === "medicine"
            ? "Invented patients only. Never type real patient details, and never use this for a real patient."
            : "Do not type real names or private details about anyone."}
        </p>
      </div>

      {!started ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (canStart) setStarted(true);
          }}
        >
          {!scenario && (
            <label className="block space-y-1 font-medium">
              Who are you talking to?
              <Input value={who} required maxLength={SITUATION_LIMITS.who} onChange={(e) => setWho(e.target.value)}
                placeholder="My head teacher" className="h-11 text-base" />
            </label>
          )}
          <label className="block space-y-1 font-medium">
            {scenario ? `${scenario.detailLabel} (optional)` : "What is happening, and what do you want?"}
            <Textarea value={detail} required={!scenario} maxLength={SITUATION_LIMITS.detail} onChange={(e) => setDetail(e.target.value)}
              placeholder={scenario?.detailExample ?? "I want to ask for more time to finish my project."} className="text-base" />
          </label>
          <Button type="submit" className="h-11 w-full sm:w-auto" disabled={!canStart}>Start practice</Button>
        </form>
      ) : (
        <>
          {detail.trim() && <p className="text-sm break-words text-muted-foreground">Your details: {detail}</p>}
          <ol aria-label="Conversation" className="space-y-2">
            {conversation.map((message, index) => (
              <li key={index} className={message.from === "you" ? "flex justify-end" : "flex justify-start"}>
                <p className={`max-w-[85%] rounded-xl border p-3 text-sm break-words whitespace-pre-wrap ${message.from === "you" ? "bg-accent text-accent-foreground" : "bg-card"}`}>
                  <span className="block text-xs font-semibold">
                    {message.from === "you" ? "You" : `${role} (${scenario && index === 0 ? "practice" : "AI"})`}
                  </span>
                  {message.text}
                </p>
              </li>
            ))}
          </ol>
        </>
      )}

      {danger && <SafetyNote />}

      {started && !result && !full && (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); send(); }}>
          <label className="block space-y-1 font-medium">
            {messages.length || scenario ? "Your reply" : "Your opening words"}
            <Textarea
              value={draft}
              maxLength={SITUATION_LIMITS.message}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  send();
                }
              }}
              readOnly={pending}
              placeholder="Say it as you would out loud."
              className="text-base"
            />
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button type="submit" className="h-11 sm:min-w-28" disabled={pending || !draft.trim()}>Send</Button>
            {turns > 0 && (
              <Button type="button" variant="outline" className="h-11" onClick={finish} disabled={pending}>
                Finish and get feedback
              </Button>
            )}
            <span className="text-xs text-muted-foreground sm:ml-auto">Turn {turns} of {SITUATION_LIMITS.turns}</span>
          </div>
        </form>
      )}

      {full && !result && (
        <div className="space-y-2">
          <p className="text-sm">That is all {SITUATION_LIMITS.turns} turns.</p>
          <Button type="button" className="h-11 w-full sm:w-auto" onClick={finish} disabled={pending}>Get feedback</Button>
        </div>
      )}

      {pending && <LoadingState label={busy} />}
      <p role="status" className="sr-only">
        {!pending && (result ? "Feedback ready." : messages.length ? "Reply ready." : "")}
      </p>
      {error && !pending && <ErrorState message={error} onRetry={retry} />}

      {result && (
        <section aria-labelledby="feedback-heading" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 id="feedback-heading" ref={feedbackHeading} tabIndex={-1} className="font-semibold outline-none">
            Your feedback <span className="text-xs font-normal text-muted-foreground">written by AI, can be wrong</span>
          </h2>
          <FeedbackText feedback={result.feedback} />
          <p className="text-xs text-muted-foreground">
            {result.saved ? "Saved. The chat itself is not saved." : "This feedback was not saved. Copy anything you want to keep."}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button type="button" className="h-11" onClick={again}>Practise again</Button>
            <CopyLine text={result.feedback.betterLine} label="Copy better line" />
            <Button type="button" variant="outline" className="h-11" onClick={onBack}>Choose another situation</Button>
          </div>
        </section>
      )}

      <p className="text-xs text-muted-foreground">
        What you type{field ? ` and your field (“${field}”)` : ""} is sent to your AI model. The chat is not saved: leaving
        this screen clears it. Only the finished feedback is saved.
      </p>
    </div>
  );
}
