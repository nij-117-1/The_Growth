"use client";

/** Practise a conversation: pick who, say what it is about, talk for a few turns, get short feedback. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { planTryAction, saveTalkAction } from "@/features/people/actions";
import { SavedTalks } from "@/features/people/components/SavedTalks";
import type { SavedTalk } from "@/features/people/lib/model";
import { replyAction, talkFeedbackAction } from "../actions/talk";
import { suggestsDanger } from "../lib/safety";
import { PEOPLE, TALK_LIMITS, type TalkFeedback, type TalkMessage } from "../types";
import { BackToFeel } from "./BackToFeel";
import { Chip } from "./Chip";
import { PracticeLine, SafetyNote } from "./SafetyNote";

interface TalkProps {
  initialSaved: SavedTalk[];
  /** Filled from a hard conversation plan. */
  initialSituation?: string;
}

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
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [pending, startTransition] = useTransition();

  const started = messages.length > 0;
  const turns = messages.filter((m) => m.from === "you").length;
  const full = turns >= TALK_LIMITS.turns;
  const danger = concern || suggestsDanger([situation, draft, ...messages.filter((m) => m.from === "you").map((m) => m.text)].join("\n"));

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

  const restart = () => {
    setMessages([]);
    setDraft("");
    setFeedback(null);
    setConcern(false);
    setError("");
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Everyday Conversations</h1>
        <p className="text-sm text-muted-foreground">Try the words here before you say them. The AI plays the other person. Leave out real names.</p>
        <Link href="/communicate/hard-talk" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring rounded">
          Big talk coming? Plan it first
        </Link>
      </header>
      <BackToFeel />

      {!started && (
        <>
          <fieldset>
            <legend className="mb-2 font-medium">Who are you talking to?</legend>
            <div className="flex flex-wrap gap-2">
              {PEOPLE.map((person) => (
                <Chip key={person.id} name="who" label={person.label} checked={who.id === person.id} onChange={() => setWho(person)} />
              ))}
            </div>
          </fieldset>
          <div className="space-y-2">
            <label className="block space-y-1 font-medium">
              What is it about?
              <Textarea value={situation} maxLength={TALK_LIMITS.situation} onChange={(e) => setSituation(e.target.value)}
                placeholder={who.example} className="text-base" />
            </label>
            <Button type="button" variant="ghost" className="h-11 sm:h-9" onClick={() => setSituation(who.example)}>
              Use the example
            </Button>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" className="size-5 shrink-0 rounded accent-primary focus-visible:ring-3 focus-visible:ring-ring" checked={push} onChange={(e) => setPush(e.target.checked)} />
            Practise holding a “no”: they keep pushing
          </label>
        </>
      )}

      {started && (
        <>
          <p className="rounded-lg border bg-muted p-3 text-sm break-words">With {who.id === "other" ? "someone" : `your ${who.label.toLowerCase()}`}: {situation}</p>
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
        </>
      )}

      {danger && <SafetyNote />}

      {!feedback && !full && (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); send(); }}>
          <label className="block space-y-1 font-medium">
            {started ? "Your reply" : "Your opening words"}
            <Textarea value={draft} maxLength={TALK_LIMITS.message} onChange={(e) => setDraft(e.target.value)}
              placeholder="Say it as you would out loud." className="text-base" />
          </label>
          <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending || !draft.trim() || !situation.trim()}>
            {started ? "Send" : "Start conversation"}
          </Button>
          {started && <p className="text-xs text-muted-foreground">Turn {turns} of {TALK_LIMITS.turns}.</p>}
        </form>
      )}
      {full && !feedback && <p className="text-sm">That is all {TALK_LIMITS.turns} turns. Get your feedback below.</p>}

      {started && (
        <div className="flex flex-wrap gap-2">
          {!feedback && (
            <Button variant={full ? "default" : "outline"} className="h-11" onClick={finish} disabled={pending}>
              Finish and get feedback
            </Button>
          )}
          <Button variant="ghost" className="h-11" onClick={restart} disabled={pending}>
            {feedback ? "Start a new conversation" : "Clear and start over"}
          </Button>
        </div>
      )}

      <p role="status" className={pending ? "flex items-center gap-2 text-sm text-muted-foreground" : "sr-only"}>
        {pending ? (<><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{busy}</>) : feedback ? "Feedback ready." : messages.length ? "Reply ready." : ""}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {feedback && (
        <section aria-label="Feedback" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">AI feedback <span className="text-xs font-normal text-muted-foreground">can be wrong</span></h2>
          {([["What worked", feedback.wentWell], ["Try instead", feedback.tryInstead], ["You could say", feedback.sayThis]] as const).map(([label, value]) => (
            <div key={label}>
              <h3 className="text-sm font-medium">{label}</h3>
              <p className="text-sm whitespace-pre-wrap text-muted-foreground">{value}</p>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button className="h-11" variant="outline" onClick={keep} disabled={pending || kept.feedback}>
              {kept.feedback ? "Feedback saved" : "Save this feedback"}
            </Button>
            <Button className="h-11" variant="outline" onClick={tryIt} disabled={pending || kept.plan}>
              {kept.plan ? "I will ask in two days" : "Try it for real: ask me in two days"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Saving keeps the feedback on your account, not the chat. You can delete it below.</p>
        </section>
      )}

      <SavedTalks items={saved} onChange={setSaved} />

      <PracticeLine>
        Your situation and messages are sent to your AI model. This app does not save the chat: leaving the page clears it.
      </PracticeLine>
    </div>
  );
}
