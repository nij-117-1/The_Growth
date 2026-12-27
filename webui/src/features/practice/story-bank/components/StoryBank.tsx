"use client";
/** Capture a real moment, shape it, tell it at three lengths, then tell a person. */
import { useId, useState } from "react";
import { Mic, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import type { ActionResult } from "@/lib/action-result";
import { addToldAction, deleteStoryAction, removeToldAction, saveStoryAction, storyFeedbackAction, storyShapeAction, type StoryFeedback } from "../actions";
import { applyShape, MAX_STORIES, type Story, type StoryInput, type StoryShape } from "../lib/schema";

const EMPTY: StoryInput = { title: "", scene: "", problem: "", turn: "", point: "" };
const PARTS = [
  { key: "scene", label: "Scene", hint: "Where and when.", example: "Monday, 8am, the shop's card machine stops." },
  { key: "problem", label: "Problem", hint: "What went wrong, or what you wanted.", example: "Twenty people were waiting and nobody carried cash." },
  { key: "turn", label: "Turn", hint: "What changed.", example: "A regular offered to keep a list so people could pay later." },
  { key: "point", label: "Point", hint: "Why you are telling this.", example: "People help more than we expect when we ask." },
] as const;

type Busy = "" | "save" | "ai" | "shape";

export function StoryBank({ initial, onChange, onPractise }: { initial: Story[]; onChange?: (stories: Story[]) => void; onPractise: (story: Story) => void }) {
  const [stories, setStoriesState] = useState(initial);
  const [adding, setAdding] = useState(initial.length === 0);
  /** Every change goes to the parent too, so other tabs see the same stories. */
  const setStories = (next: Story[]) => {
    setStoriesState(next);
    onChange?.(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{stories.length} of {MAX_STORIES} stories</span>
        {!adding && <Button className="h-11" onClick={() => setAdding(true)}>Add a story</Button>}
      </div>

      {adding && (
        <section aria-labelledby="new-story-heading" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 id="new-story-heading" className="text-base font-semibold">New story</h2>
          {stories.length === 0 && (
            <div className="rounded-lg border border-dashed p-3 text-sm">
              <p className="font-medium">Start with one true moment.</p>
              <p className="text-muted-foreground">A story here is something that really happened and takes under two minutes to tell. Try a time something went wrong and you fixed it, or a time you helped someone.</p>
            </div>
          )}
          <Editor id={null} initial={EMPTY} onSaved={(next) => { setStories(next); setAdding(false); }} onCancel={stories.length > 0 ? () => setAdding(false) : undefined} />
        </section>
      )}

      {!adding && stories.length === 0 && <p className="text-sm text-muted-foreground">No stories yet.</p>}

      <ul className="space-y-3">
        {stories.map((story) => (
          <li key={story.id}>
            <StoryCard story={story} onChange={setStories} onPractise={onPractise} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Editor({ id, initial, onSaved, onCancel }: { id: string | null; initial: StoryInput; onSaved: (stories: Story[]) => void; onCancel?: () => void }) {
  const uid = useId();
  const [form, setForm] = useState<StoryInput>(initial);
  const [busy, setBusy] = useState<Busy>("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState<StoryFeedback | null>(null);
  const [suggestion, setSuggestion] = useState<StoryShape | null>(null);
  const needsName = !form.title.trim();

  /** Any edit makes earlier AI answers out of date, so they are cleared. */
  const set = (key: keyof StoryInput, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setFeedback(null);
    setSuggestion(null);
  };

  const run = async <T,>(name: Busy, work: () => Promise<ActionResult<T>>, done: (data: T) => void) => {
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

  const useSuggestion = () => {
    if (!suggestion) return;
    setForm((current) => applyShape(current, suggestion));
    setSuggestion(null);
    setFeedback(null);
    setSaved(false);
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void run("save", () => saveStoryAction(id, form), (next) => {
          setSaved(true);
          onSaved(next);
        });
      }}
    >
      <div className="space-y-1">
        <label htmlFor={`${uid}-title`} className="block text-sm font-medium">Short name</label>
        <VoiceInput
          id={`${uid}-title`}
          aria-label="Short name"
          required
          maxLength={100}
          autoComplete="off"
          placeholder="The card machine morning"
          className="h-11 text-base"
          value={form.title}
          onChange={(event) => set("title", event.target.value)}
        />
        <p className="text-xs text-muted-foreground">Something you will recognise in a list.</p>
      </div>

      <ol className="space-y-4">
        {PARTS.map((part, index) => {
          const hintId = `${uid}-${part.key}-hint`;
          return (
            <li key={part.key} className="space-y-1">
              <label htmlFor={`${uid}-${part.key}`} className="block text-sm font-medium">
                <span className="text-muted-foreground">{index + 1}. </span>
                {part.label}
              </label>
              <p id={hintId} className="text-xs text-muted-foreground">{part.hint}</p>
              <VoiceTextarea
                id={`${uid}-${part.key}`}
                aria-label={part.label}
                aria-describedby={hintId}
                className="text-base"
                rows={2}
                maxLength={1000}
                placeholder={`For example: ${part.example}`}
                value={form[part.key]}
                onChange={(event) => set(part.key, event.target.value)}
              />
            </li>
          );
        })}
      </ol>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="h-11" disabled={Boolean(busy)}>{busy === "save" ? "Saving…" : "Save story"}</Button>
          {onCancel && <Button type="button" variant="ghost" className="h-11" disabled={Boolean(busy)} onClick={onCancel}>Cancel</Button>}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="AI help">
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={Boolean(busy) || needsName}
            aria-describedby={`${uid}-ai-help`}
            onClick={() => void run("ai", () => storyFeedbackAction(form), setFeedback)}
          >
            {busy === "ai" ? "Listening…" : "Check with AI"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={Boolean(busy) || needsName}
            aria-describedby={`${uid}-ai-help`}
            onClick={() => void run("shape", () => storyShapeAction(form), setSuggestion)}
          >
            <Sparkles aria-hidden="true" /> {busy === "shape" ? "Shaping…" : "Shape with AI"}
          </Button>
        </div>
        <p id={`${uid}-ai-help`} className="text-xs text-muted-foreground">
          {needsName
            ? "Give the story a short name to use AI help."
            : "Check with AI tells you what a listener would take from it. Shape with AI offers tighter wording you can accept or ignore. Both send the four parts to your AI model. Saving does not."}
        </p>
      </div>

      {saved && <p role="status" className="text-sm text-muted-foreground">Saved.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {feedback && (
        <div role="status" aria-label="Listener check" className="space-y-1 rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">AI-generated: a listener would {feedback.why_it_matters === "clear" ? "know" : feedback.why_it_matters === "partly clear" ? "partly know" : "not yet know"} why it matters</p>
          <p>A listener might remember: {feedback.what_a_listener_would_remember}</p>
          <p>{feedback.why_it_matters_reasoning}</p>
          <p>One change to try: {feedback.one_change}</p>
        </div>
      )}

      {suggestion && (
        <section aria-labelledby={`${uid}-shape-heading`} className="space-y-3 rounded-lg border border-dashed p-3 text-sm">
          <div className="space-y-1">
            <h3 id={`${uid}-shape-heading`} className="font-medium">AI suggestion (not saved)</h3>
            <p className="text-xs text-muted-foreground">AI-generated. Check every line is true before you use it.</p>
            {suggestion.what_changed && <p>{suggestion.what_changed}</p>}
          </div>
          <dl className="space-y-2">
            {PARTS.map((part) => (
              <div key={part.key}>
                <dt className="font-medium">{part.label}</dt>
                <dd className="whitespace-pre-line break-words text-muted-foreground">{suggestion[part.key] || "Left empty."}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11" onClick={useSuggestion}>Use these parts</Button>
            <Button type="button" variant="ghost" className="h-11" onClick={() => setSuggestion(null)}>Keep my version</Button>
          </div>
        </section>
      )}
    </form>
  );
}

function StoryCard({ story, onChange, onPractise }: { story: Story; onChange: (stories: Story[]) => void; onPractise: (story: Story) => void }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reaction, setReaction] = useState("");
  const [error, setError] = useState("");
  const uid = useId();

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
    <details className="group rounded-xl border bg-card p-3">
      <summary className="flex min-h-11 cursor-pointer list-none flex-col justify-center gap-0.5 py-1">
        <span className="flex flex-wrap items-baseline gap-x-2 font-medium">
          {story.title}
          {story.told.length > 0 && <span className="text-sm font-normal text-muted-foreground">told {story.told.length}×</span>}
        </span>
        {story.point && <span className="line-clamp-1 text-sm text-muted-foreground">{story.point}</span>}
      </summary>
      <div className="space-y-5 pt-3">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Tell it out loud, record it and rate it in Practise.</p>
          <Button className="h-11" onClick={() => onPractise(story)}>
            <Mic aria-hidden="true" /> Practise this story
          </Button>
        </div>

        <div className="space-y-2">
          <Button variant="outline" className="h-11" aria-expanded={editing} aria-controls={`${uid}-editor`} onClick={() => setEditing((open) => !open)}>
            <Pencil aria-hidden="true" /> {editing ? "Close the editor" : "Edit the story"}
          </Button>
          {editing && (
            <div id={`${uid}-editor`} className="rounded-xl border bg-muted/30 p-3">
              <Editor id={story.id} initial={story} onSaved={onChange} onCancel={() => setEditing(false)} />
            </div>
          )}
        </div>

        <section aria-labelledby={`${uid}-told`} className="space-y-2">
          <h3 id={`${uid}-told`} className="text-sm font-medium">Told it to a real person?</h3>
          <div className="flex flex-wrap gap-2">
            <VoiceInput
              aria-label="How they reacted"
              placeholder="How did they react? (optional)"
              className="h-11 min-w-0 flex-1 text-base"
              maxLength={500}
              value={reaction}
              onChange={(event) => setReaction(event.target.value)}
              wrapperClassName="min-w-0 flex-1 basis-56"
            />
            <Button variant="outline" className="h-11" onClick={() => void apply(addToldAction(story.id, reaction), () => setReaction(""))}>I told it</Button>
          </div>
          {story.told.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {story.told.map((entry) => (
                <li key={entry.id} className="flex items-center gap-2 px-3 text-sm">
                  <span className="min-w-0 flex-1 break-words py-2">{entry.day}{entry.reaction && `: ${entry.reaction}`}</span>
                  <Button variant="ghost" className="h-11" aria-label={`Remove the telling on ${entry.day}`} onClick={() => void apply(removeToldAction(story.id, entry.id))}>Undo</Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="border-t pt-3">
          <Button
            variant={confirming ? "destructive" : "ghost"}
            className="h-11 whitespace-normal"
            onClick={() => (confirming ? void apply(deleteStoryAction(story.id)) : setConfirming(true))}
            onBlur={() => setConfirming(false)}
          >
            <Trash2 aria-hidden="true" /> {confirming ? `Delete “${story.title}”?` : "Delete story"}
          </Button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </details>
  );
}
