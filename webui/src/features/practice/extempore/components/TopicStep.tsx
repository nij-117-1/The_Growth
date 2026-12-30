"use client";
/** Step 1: choose the topic (AI, your own, or a saved story), then the time and the prep. */
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import type { Story } from "../../story-bank/lib/schema";
import { newTopicAction } from "../actions";
import { MAX_TOPIC_CHARS, PREP_SECONDS, TIME_MINUTES } from "../lib/topic";
import type { Topic, TopicSource } from "../lib/take";

const chip = "flex min-h-11 cursor-pointer items-center rounded-md border border-border px-3 text-sm has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring";
const MODES: { value: TopicSource; label: string; hint: string }[] = [
  { value: "ai", label: "Give me a topic", hint: "AI picks one everyday topic and a way in." },
  { value: "own", label: "I will choose", hint: "Write the topic you want to speak on." },
  { value: "story", label: "One of my stories", hint: "Tell a true story from your Story Bank." },
];

interface Props {
  topic: Topic | null;
  onTopic: (topic: Topic | null) => void;
  stories: Story[];
  /** Recent topics, so a new suggestion does not repeat them. */
  avoid: string[];
  minutes: number;
  onMinutes: (minutes: number) => void;
  prep: number;
  onPrep: (seconds: number) => void;
  onStart: () => void;
  /** Why recording is not possible right now (for example, the take limit). */
  blocked?: string;
}

export function TopicStep({ topic, onTopic, stories, avoid, minutes, onMinutes, prep, onPrep, onStart, blocked }: Props) {
  const uid = useId();
  const [mode, setMode] = useState<TopicSource>(topic?.source ?? "ai");
  const [own, setOwn] = useState(topic?.source === "own" ? topic.text : "");
  const [storyId, setStoryId] = useState(topic?.storyId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = (next: TopicSource) => {
    setMode(next);
    setError("");
    if (next === "own") onTopic(own.trim() ? { text: own.trim(), source: "own" } : null);
    else if (next === "story") {
      const story = stories.find((item) => item.id === storyId);
      onTopic(story ? storyTopic(story) : null);
    } else if (topic?.source !== "ai") onTopic(null);
  };

  const suggest = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await newTopicAction(avoid);
      if (result.ok) onTopic({ text: result.data.topic, source: "ai", angle: result.data.angle });
      else setError(result.error);
    } catch {
      setError("Could not reach the topic service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">Where does the topic come from?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {MODES.map((item) => (
            <label key={item.value} className={`${chip} flex-col items-start gap-0.5 py-2`}>
              <span className="flex items-center gap-2 font-medium">
                <input type="radio" name={`${uid}-mode`} className="sr-only" checked={mode === item.value} onChange={() => pick(item.value)} />
                {item.label}
              </span>
              <span className="text-xs text-muted-foreground">{item.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "ai" && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          {topic?.source === "ai" ? (
            <div className="space-y-1">
              <span className="inline-block rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">AI-generated topic</span>
              <p className="text-lg font-semibold leading-snug">{topic.text}</p>
              {topic.angle && <p className="text-sm text-muted-foreground">A way in: {topic.angle}</p>}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Get a topic, then speak on it for {minutes} minute{minutes > 1 ? "s" : ""}. You can ask for another one.</p>
          )}
          <Button variant={topic?.source === "ai" ? "outline" : "default"} className="h-11" disabled={busy} onClick={() => void suggest()}>
            {busy ? "Finding a topic…" : topic?.source === "ai" ? "Another topic" : "Give me a topic"}
          </Button>
          <p className="text-xs text-muted-foreground">Sends the topics of your 8 most recent takes to the AI model in your settings, so it does not repeat them. Nothing else is sent.</p>
        </div>
      )}

      {mode === "own" && (
        <div className="space-y-1">
          <label htmlFor={`${uid}-own`} className="block text-sm font-medium">Your topic</label>
          <VoiceTextarea
            id={`${uid}-own`}
            aria-label="Your topic"
            rows={2}
            maxLength={MAX_TOPIC_CHARS}
            placeholder="For example: A time I changed my mind about something small"
            className="text-base"
            value={own}
            onChange={(event) => {
              setOwn(event.target.value);
              onTopic(event.target.value.trim() ? { text: event.target.value.trim(), source: "own" } : null);
            }}
          />
        </div>
      )}

      {mode === "story" && (
        <div className="space-y-1">
          <label htmlFor={`${uid}-story`} className="block text-sm font-medium">Story to tell</label>
          {stories.length === 0 ? (
            <p className="text-sm text-muted-foreground">You have no stories yet. Add one in My stories, then come back.</p>
          ) : (
            <select
              id={`${uid}-story`}
              className="h-11 w-full rounded-md border border-input bg-background px-2 text-base"
              value={storyId}
              onChange={(event) => {
                setStoryId(event.target.value);
                const story = stories.find((item) => item.id === event.target.value);
                onTopic(story ? storyTopic(story) : null);
              }}
            >
              <option value="">Choose a story</option>
              {stories.map((story) => (
                <option key={story.id} value={story.id}>{story.title}</option>
              ))}
            </select>
          )}
        </div>
      )}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {/* Progressive disclosure: the usual settings stay out of the way; the summary shows what is set. */}
      <details className="group rounded-lg border bg-background p-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md text-sm focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <span className="font-medium">
            {minutes} min to speak · {prep === 0 ? "no thinking time" : `${prep} s to think`}
          </span>
          <span className="text-foreground underline underline-offset-2 group-open:hidden">Change</span>
          <span className="hidden text-foreground underline underline-offset-2 group-open:inline">Done</span>
        </summary>
        <div className="grid gap-4 pt-3 sm:grid-cols-2">
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Time to speak</legend>
            <div className="flex flex-wrap gap-2">
              {TIME_MINUTES.map((n) => (
                <label key={n} className={chip}>
                  <input type="radio" name={`${uid}-time`} className="sr-only" checked={minutes === n} onChange={() => onMinutes(n)} />
                  {n} min
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Thinking time</legend>
            <div className="flex flex-wrap gap-2">
              {PREP_SECONDS.map((seconds) => (
                <label key={seconds} className={chip}>
                  <input type="radio" name={`${uid}-prep`} className="sr-only" checked={prep === seconds} onChange={() => onPrep(seconds)} />
                  {seconds === 0 ? "None" : `${seconds} s`}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <Button className="h-11" disabled={!topic || busy || Boolean(blocked)} onClick={onStart}>Start: I am ready to speak</Button>
        {blocked ? <p role="status" className="text-sm text-muted-foreground">{blocked}</p> : !topic && <p className="text-sm text-muted-foreground">Choose a topic to start.</p>}
      </div>
    </div>
  );
}

/** A saved story becomes a topic: its title is the prompt and its point is the way in. */
export function storyTopic(story: Story): Topic {
  return { text: `Tell the story: ${story.title}`, source: "story", storyId: story.id, angle: story.point || undefined };
}
