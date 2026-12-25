"use client";
/** Capture a real moment, shape it, tell it at three lengths, then tell a person. */
import { useEffect, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import { useRecorder } from "../../speech-rehearsal/hooks/useRecorder";
import { formatSeconds } from "../../speech-rehearsal/lib/analyse";
import { addToldAction, deleteStoryAction, logTellingAction, removeToldAction, saveStoryAction, storyFeedbackAction, type StoryFeedback } from "../actions";
import { LENGTHS, type Story, type StoryInput } from "../lib/schema";

const EMPTY: StoryInput = { title: "", scene: "", problem: "", turn: "", point: "" };
const PARTS = [
  { key: "scene", label: "Scene: where and when", example: "Monday, 8am, the shop's card machine stops." },
  { key: "problem", label: "Problem: what went wrong or what you wanted", example: "Twenty people were waiting and nobody carried cash." },
  { key: "turn", label: "Turn: what changed", example: "A regular offered to keep a list so people could pay later." },
  { key: "point", label: "Point: why you are telling this", example: "People help more than we expect when we ask." },
] as const;

export function StoryBank({ initial }: { initial: Story[] }) {
  const [stories, setStories] = useState(initial);
  const [adding, setAdding] = useState(initial.length === 0);

  return (
    <div className="space-y-3">
      {adding ? (
        <div className="rounded-xl border bg-card p-4">
          <Editor id={null} initial={EMPTY} onSaved={(next) => { setStories(next); setAdding(false); }} />
        </div>
      ) : (
        <Button className="h-11" onClick={() => setAdding(true)}>Add a story</Button>
      )}
      {stories.map((story) => (
        <StoryCard key={story.id} story={story} onChange={setStories} />
      ))}
    </div>
  );
}

function Editor({ id, initial, onSaved }: { id: string | null; initial: StoryInput; onSaved: (stories: Story[]) => void }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState<StoryFeedback | null>(null);
  const set = (key: keyof StoryInput, value: string) => {
    setForm({ ...form, [key]: value });
    setSaved(false);
  };

  const run = async <T,>(name: string, work: () => Promise<ActionResult<T>>, done: (data: T) => void) => {
    setBusy(name);
    setError("");
    try {
      const result = await work();
      if (result.ok) done(result.data);
      else setError(result.error);
    } catch {
      setError("Something went wrong. Your text is still here.");
    } finally {
      setBusy("");
    }
  };

  return (
    <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void run("save", () => saveStoryAction(id, form), (next) => { setSaved(true); onSaved(next); }); }}>
      <label className="block text-sm font-medium">
        Short name
        <Input className="mt-1 h-11 text-base" maxLength={100} placeholder="The card machine morning" value={form.title} onChange={(event) => set("title", event.target.value)} />
      </label>
      {PARTS.map((part) => (
        <label key={part.key} className="block text-sm font-medium">
          {part.label}
          <Textarea className="mt-1 text-base" rows={2} maxLength={1000} placeholder={part.example} value={form[part.key]} onChange={(event) => set(part.key, event.target.value)} />
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={Boolean(busy)}>{busy === "save" ? "Saving…" : "Save story"}</Button>
        <Button type="button" variant="outline" className="h-11" disabled={Boolean(busy) || !form.title.trim()} onClick={() => void run("ai", () => storyFeedbackAction(form), setFeedback)}>
          {busy === "ai" ? "Listening…" : "Would a listener know why it matters?"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">The question button sends the four parts to your AI model. Saving does not.</p>
      {saved && <p role="status" className="text-sm text-muted-foreground">Saved.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {feedback && (
        <div role="status" className="space-y-1 rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">AI-generated: why it matters is {feedback.why_it_matters}</p>
          <p>A listener might remember: {feedback.what_a_listener_would_remember}</p>
          <p>{feedback.why_it_matters_reasoning}</p>
          <p>One change to try: {feedback.one_change}</p>
        </div>
      )}
    </form>
  );
}

function StoryCard({ story, onChange }: { story: Story; onChange: (stories: Story[]) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [reaction, setReaction] = useState("");
  const [error, setError] = useState("");

  const apply = async (work: Promise<ActionResult<Story[]>>, after?: () => void) => {
    setError("");
    try {
      const result = await work;
      if (!result.ok) return setError(result.error);
      onChange(result.data);
      after?.();
    } catch {
      setError("Something went wrong. Try again.");
    }
  };

  return (
    <details className="rounded-xl border bg-card p-3">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium">
        {story.title}
        {story.told.length > 0 && <span className="ml-2 text-sm font-normal text-muted-foreground">told {story.told.length}×</span>}
      </summary>
      <div className="space-y-4 pt-2">
        <Teller story={story} />
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Edit the story</summary>
          <Editor id={story.id} initial={story} onSaved={onChange} />
        </details>
        <section aria-label="Told to a real person" className="space-y-2">
          <h3 className="text-sm font-medium">Told it to a real person?</h3>
          <div className="flex flex-wrap gap-2">
            <Input aria-label="How they reacted" placeholder="How did they react? (optional)" className="h-11 min-w-0 flex-1 text-base" maxLength={500} value={reaction} onChange={(event) => setReaction(event.target.value)} />
            <Button variant="outline" className="h-11" onClick={() => void apply(addToldAction(story.id, reaction), () => setReaction(""))}>I told it</Button>
          </div>
          <ul className="space-y-1">
            {story.told.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 break-words">{entry.day}{entry.reaction && `: ${entry.reaction}`}</span>
                <Button variant="ghost" className="h-11" onClick={() => void apply(removeToldAction(story.id, entry.id))}>Undo</Button>
              </li>
            ))}
          </ul>
        </section>
        <Button variant="ghost" className="h-auto min-h-11 whitespace-normal" onClick={() => (confirming ? void apply(deleteStoryAction(story.id)) : setConfirming(true))} onBlur={() => setConfirming(false)}>
          <Trash2 aria-hidden="true" /> {confirming ? `Delete “${story.title}”?` : "Delete story"}
        </Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </details>
  );
}

function Teller({ story }: { story: Story }) {
  const [length, setLength] = useState<(typeof LENGTHS)[number]>(60);
  const [take, setTake] = useState<{ url: string; seconds: number } | null>(null);
  const recording = useRecorder(length + 30, (blob, seconds) => {
    setTake({ url: URL.createObjectURL(blob), seconds });
    void logTellingAction(story.id, length).catch(() => {});
  });
  const url = take?.url;
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const live = recording.state === "recording";

  return (
    <section aria-label="Tell it out loud" className="space-y-2">
      <h3 className="text-sm font-medium">Tell it out loud, without reading</h3>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Length">
        {LENGTHS.map((n) => (
          <Button key={n} className="h-11" variant={length === n ? "secondary" : "outline"} aria-pressed={length === n} disabled={live} onClick={() => setLength(n)}>{n}s</Button>
        ))}
        <Button className="h-11" disabled={recording.state === "starting"} onClick={live ? recording.stop : recording.start}>
          {live ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />} {live ? "Stop" : "Record"}
        </Button>
      </div>
      <p role="status" className="text-xs text-muted-foreground">{live ? "Recording…" : "The recording stays on this device and is gone when you leave the page."}</p>
      {recording.error && <p role="alert" className="text-sm text-destructive">{recording.error}</p>}
      {take && (
        <>
          <p className="text-sm">You took {formatSeconds(take.seconds)} for a {length}-second telling.</p>
          <audio controls src={take.url} className="w-full" aria-label="Your telling" />
        </>
      )}
    </section>
  );
}
