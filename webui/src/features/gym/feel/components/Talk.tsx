"use client";

/** Practise a conversation: pick who, say what it is about, talk for a few turns, get short feedback. */
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Coffee, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, ErrorState, LoadingState } from "@/features/common/components/states";
import { PageHeader } from "@/features/common/components/page-header";
import { planTryAction, saveTalkAction } from "@/features/people/actions";
import { SavedTalks } from "@/features/people/components/SavedTalks";
import type { SavedTalk } from "@/features/people/lib/model";
import { replyAction, talkFeedbackAction } from "../actions/talk";
import { canStart, startHint, turnProgress } from "../lib/talk-flow";
import { suggestsDanger } from "../lib/safety";
import { PEOPLE, TALK_LIMITS, type TalkFeedback, type TalkMessage } from "../types";
import { Chip } from "./Chip";
import { HelpNow, PracticeLine, SafetyNote } from "./SafetyNote";

interface TalkProps {
  initialSaved: SavedTalk[];
  /** Filled from a hard conversation plan. */
  initialSituation?: string;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: two columns on desktop (the scene stays beside the conversation), one primary action per step, a worked example in the empty conversation instead of a blank box, a turn bar, a "Run it again with this line" loop after feedback, and a named confirm before a conversation is cleared. Phones stack the same parts in one column.
export function Talk({ initialSaved, initialSituation = "" }: TalkProps) {
  const [who, setWho] = useState<(typeof PEOPLE)[number]>(initialSituation ? PEOPLE[PEOPLE.length - 1] : PEOPLE[0]);
  const [situation, setSituation] = useState(initialSituation);
  const [push, setPush] = useState(false);
  const [saved, setSaved] = useState(initialSaved);
  const [kept, setKept] = useState({ feedback: false, plan: false });
  const [messages, setMessages] = useState<TalkMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState<TalkFeedback | null>(null);
  const [concern, setConcern] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [pending, startTransition] = useTransition();
  const draftRef = useRef<HTMLTextAreaElement>(null);

  const started = messages.length > 0;
  const turns = messages.filter((m) => m.from === "you").length;
  const progress = turnProgress(turns, TALK_LIMITS.turns);
  const full = progress.full;
  const danger = concern || suggestsDanger([situation, draft, ...messages.filter((m) => m.from === "you").map((m) => m.text)].join("\n"));
  const ready = started ? draft.trim().length > 0 : canStart(situation, draft);
  const hint = started ? (draft.trim() ? "" : "Write your reply to keep going.") : startHint(situation, draft);
  const whoPhrase = who.id === "other" ? "someone" : `your ${who.label.toLowerCase()}`;

  const run = (label: string, work: () => Promise<void>) => {
    setError("");
    setBusy(label);
    startTransition(async () => {
      try {
        await work();
      } catch {
        setError("Something went wrong. Your text is kept. Try again.");
      }
    });
  };

  const send = () =>
    run("Waiting for a reply…", async () => {
      const next: TalkMessage[] = [...messages, { from: "you", text: draft.trim() }];
      const result = await replyAction({ who: who.id, situation, push, messages: next });
      if (!result.ok) return setError(result.error);
      setMessages([...next, { from: "them", text: result.data.reply.slice(0, TALK_LIMITS.message * 2) }]);
      setDraft("");
      setFeedback(null);
      if (result.data.safetyConcern) setConcern(true);
    });

  const finish = () =>
    run("Reading the conversation…", async () => {
      const result = await talkFeedbackAction({ who: who.id, situation, push, messages });
      if (!result.ok) return setError(result.error);
      setFeedback(result.data);
      setKept({ feedback: false, plan: false });
      if (result.data.safetyConcern) setConcern(true);
    });

  const keep = () =>
    run("Saving…", async () => {
      const result = await saveTalkAction({
        who: who.label,
        wentWell: feedback!.wentWell.slice(0, 600),
        tryInstead: feedback!.tryInstead.slice(0, 600),
        sayThis: feedback!.sayThis.slice(0, 600),
        yourLines: messages.filter((m) => m.from === "you").map((m) => m.text),
      });
      if (!result.ok) return setError(result.error);
      setSaved(result.data);
      setKept((k) => ({ ...k, feedback: true }));
    });

  const tryIt = () =>
    run("Saving…", async () => {
      const result = await planTryAction(who.id === "other" ? "person" : who.label.toLowerCase(), feedback!.sayThis);
      if (!result.ok) return setError(result.error);
      setKept((k) => ({ ...k, plan: true }));
    });

  // Clears the chat only. The scene and the person stay, so the same talk can be run again.
  const restart = () => {
    setMessages([]);
    setDraft("");
    setFeedback(null);
    setConcern(false);
    setConfirmClear(false);
    setKept({ feedback: false, plan: false });
    setError("");
  };

  // The "You could say" line becomes the opening words, so the next talk tries it. Nothing is sent until the writer starts it.
  const runAgain = () => {
    const line = feedback?.sayThis.slice(0, TALK_LIMITS.message) ?? "";
    restart();
    setDraft(line);
    requestAnimationFrame(() => draftRef.current?.focus());
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <nav aria-label="Back" className="text-sm">
          <Link href="/personal/feel" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            ← Feel
          </Link>
        </nav>
        <HelpNow />
      </div>

      <PageHeader
        icon={Coffee}
        title="Everyday Conversations"
        description="Try the words here before you say them. The AI plays the other person. Leave out real names."
        actions={
          <Link href="/communicate/hard-talk" className="inline-flex min-h-11 items-center rounded text-sm font-medium underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring">
            Big talk coming? Plan it first
          </Link>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section aria-labelledby="talk-scene" className="min-w-0 space-y-4 rounded-xl border bg-card p-4 lg:sticky lg:top-4">
          <h2 id="talk-scene" className="font-semibold">{started ? "The scene" : "Set the scene"}</h2>
          {!started ? (
            <>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Who are you talking to?</legend>
                <div className="flex flex-wrap gap-2">
                  {PEOPLE.map((person) => (
                    <Chip key={person.id} name="who" label={person.label} checked={who.id === person.id} onChange={() => setWho(person)} />
                  ))}
                </div>
              </fieldset>
              <div className="space-y-2">
                <label className="block space-y-1 text-sm font-medium">
                  What is it about?
                  <Textarea value={situation} maxLength={TALK_LIMITS.situation} onChange={(e) => setSituation(e.target.value)}
                    placeholder={who.example} className="text-base" />
                </label>
                <Button type="button" variant="ghost" onClick={() => setSituation(who.example)}>
                  Use the example
                </Button>
              </div>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" className="size-5 shrink-0 rounded accent-primary focus-visible:ring-3 focus-visible:ring-ring" checked={push} onChange={(e) => setPush(e.target.checked)} />
                Practise holding a “no”: they keep pushing
              </label>
            </>
          ) : (
            <>
              <div className="space-y-1 text-sm">
                <p className="font-medium">With {whoPhrase}</p>
                <p className="break-words text-muted-foreground">{situation}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm" aria-hidden="true">Turn {progress.done} of {progress.limit}</p>
                <progress className="h-2 w-full overflow-hidden rounded-full accent-primary" value={progress.done} max={progress.limit} aria-label={`Turns used: ${progress.done} of ${progress.limit}`} />
              </div>
              {confirmClear ? (
                <div role="group" aria-label="Clear this conversation" className="space-y-2 rounded-lg border p-3 text-sm">
                  <p>Clear this conversation? Its messages are lost, and any feedback you have not saved.</p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="destructive" onClick={restart} disabled={pending}>Yes, clear it</Button>
                    <Button variant="outline" onClick={() => setConfirmClear(false)}>Keep it</Button>
                  </div>
                </div>
              ) : (
                <Button variant="ghost" onClick={() => setConfirmClear(true)} disabled={pending}>
                  Clear and start over
                </Button>
              )}
            </>
          )}
        </section>

        <div className="min-w-0 space-y-4">
          {!started && (
            <EmptyState icon={MessagesSquare} title="Your conversation appears here">
              <div className="space-y-1 text-left">
                <p className="text-xs">Example, not from the AI:</p>
                <p><span className="font-medium text-foreground">Partner:</span> Can we talk about the housework? I feel like I do most of it.</p>
                <p><span className="font-medium text-foreground">You:</span> I want us to share it. Could we each take two jobs this week?</p>
              </div>
            </EmptyState>
          )}

          {started && (
            <ol aria-label="Conversation" className="space-y-2">
              {messages.map((message, index) => (
                <li key={index} className={message.from === "you" ? "flex justify-end" : "flex justify-start"}>
                  <p className={`max-w-[85%] rounded-xl border p-3 text-sm whitespace-pre-wrap break-words ${message.from === "you" ? "bg-accent text-accent-foreground" : "bg-card"}`}>
                    <span className="block text-xs font-semibold">{message.from === "you" ? "You" : `${who.label} (AI)`}</span>
                    {message.text}
                  </p>
                </li>
              ))}
            </ol>
          )}

          {danger && <SafetyNote />}

          {pending && <LoadingState label={busy} />}

          {!feedback && !full && (
            <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); if (ready) send(); }}>
              <label className="block space-y-1 font-medium">
                {started ? "Your reply" : "Your opening words"}
                <Textarea ref={draftRef} value={draft} maxLength={TALK_LIMITS.message} onChange={(e) => setDraft(e.target.value)}
                  placeholder="Say it as you would out loud." className="text-base" aria-describedby="talk-hint" />
              </label>
              <p id="talk-hint" className="text-xs text-muted-foreground">{hint}</p>
              <Button type="submit" className="w-full sm:w-auto" disabled={pending || !ready}>
                {started ? "Send" : "Start conversation"}
              </Button>
            </form>
          )}

          {full && !feedback && <p className="text-sm">That is all {TALK_LIMITS.turns} turns. Finish to get your feedback.</p>}

          {started && !feedback && (
            <Button variant={full ? "default" : "outline"} onClick={finish} disabled={pending}>
              Finish and get feedback
            </Button>
          )}

          <p role="status" className="sr-only">
            {!pending && (feedback ? "Feedback ready." : messages.length ? "Reply ready." : "")}
          </p>
          {error && <ErrorState message={error} />}

          {feedback && (
            <section aria-labelledby="talk-feedback" className="space-y-3 rounded-xl border bg-card p-4">
              <h2 id="talk-feedback" className="font-semibold">AI feedback <span className="text-xs font-normal text-muted-foreground">can be wrong</span></h2>
              {([["What worked", feedback.wentWell], ["Try instead", feedback.tryInstead], ["You could say", feedback.sayThis]] as const).map(([label, value]) => (
                <div key={label}>
                  <h3 className="text-sm font-medium">{label}</h3>
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">{value}</p>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <Button onClick={runAgain} disabled={pending || !feedback.sayThis.trim()}>
                  Run it again with this line
                </Button>
                <Button variant="outline" onClick={keep} disabled={pending || kept.feedback}>
                  {kept.feedback ? "Feedback saved" : "Save this feedback"}
                </Button>
                <Button variant="outline" onClick={tryIt} disabled={pending || kept.plan}>
                  {kept.plan ? "I will ask in two days" : "Try it for real: ask me in two days"}
                </Button>
                <Button variant="ghost" onClick={restart} disabled={pending}>
                  Start a new conversation
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Saving keeps the feedback on your account, not the chat. You can delete it below.</p>
            </section>
          )}

          <SavedTalks items={saved} onChange={setSaved} />
        </div>
      </div>

      <PracticeLine>
        Your situation and messages are sent to your AI model. This app does not save the chat: leaving the page clears it.
      </PracticeLine>
    </div>
  );
}
