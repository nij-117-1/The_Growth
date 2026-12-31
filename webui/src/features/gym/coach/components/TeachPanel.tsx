"use client";
/**
 * Ask the coach for a concept. The model writes the lesson and the practice rules. The person reviews a
 * sample question per level before saving, so a rule that looks wrong can be discarded.
 */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { draftConceptAction, saveConceptAction } from "../actions";
import { makeQuestion, type Concept } from "../lib/concept";
import type { CoachProgress } from "../lib/progress";

export function TeachPanel({
  onCancel,
  onSaved,
}: {
  onCancel: () => void;
  onSaved: (concept: Concept, data: { concepts: Concept[]; progress: CoachProgress }) => void;
}) {
  const [topic, setTopic] = useState("");
  const [draft, setDraft] = useState<Concept | null>(null);
  const [busy, setBusy] = useState<"making" | "saving" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const make = async () => {
    setBusy("making");
    setError(null);
    const result = await draftConceptAction(topic).catch(() => ({ ok: false as const, error: "The coach could not be reached. Try again." }));
    setBusy(null);
    if (result.ok) setDraft(result.data);
    else setError(result.error);
  };

  const save = async () => {
    if (!draft) return;
    setBusy("saving");
    setError(null);
    const result = await saveConceptAction(draft).catch(() => ({ ok: false as const, error: "Could not save. Try again." }));
    setBusy(null);
    if (result.ok) onSaved(draft, result.data);
    else setError(result.error);
  };

  return (
    <section aria-labelledby="teach-heading" className="space-y-4 rounded-lg border border-border bg-card p-6">
      <h2 id="teach-heading" className="text-lg font-semibold">
        Ask the coach
      </h2>

      {!draft && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void make();
          }}
        >
          <label htmlFor="coach-topic" className="block text-sm font-medium">
            Which concept or trick?
          </label>
          <input
            id="coach-topic"
            value={topic}
            maxLength={200}
            onChange={(e) => setTopic(e.target.value)}
            placeholder='For example "squares of numbers near 100" or "2×2 determinants"'
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-base"
          />
          <p className="text-xs text-muted-foreground">
            AI-generated. The topic you type is sent to your AI model, and nothing else. The lesson and practice rules are checked by code before you can save them.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="min-h-11" disabled={busy !== null || topic.trim().length < 3}>
              {busy === "making" ? "Making the lesson…" : "Make the lesson"}
            </Button>
            <Button type="button" variant="ghost" className="min-h-11" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {draft && (
        <div className="space-y-4">
          <div>
            <h3 className="text-xl font-semibold">{draft.title}</h3>
            <p className="text-sm text-muted-foreground">{draft.summary}</p>
            <p className="mt-1 text-xs text-muted-foreground">AI-generated lesson. Its practice rules passed the checks.</p>
          </div>
          <section aria-labelledby="draft-lesson" className="space-y-2">
            <h4 id="draft-lesson" className="font-medium">
              The idea
            </h4>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {draft.lesson.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="draft-check" className="space-y-2">
            <h4 id="draft-check" className="font-medium">
              Sample question at each level. Check they look right.
            </h4>
            <ul className="space-y-1 text-sm">
              {draft.levels.map((_, i) => {
                const sample = makeQuestion(draft, i + 1, 2024 + i);
                return (
                  <li key={i} className="rounded-md bg-muted/40 p-2">
                    <span className="text-xs text-muted-foreground">Level {i + 1}</span> {sample.prompt}{" "}
                    <span className="text-muted-foreground">answer {sample.answerText}</span>
                  </li>
                );
              })}
            </ul>
          </section>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={save} disabled={busy !== null}>
              {busy === "saving" ? "Saving…" : "Save to my library"}
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => setDraft(null)} disabled={busy !== null}>
              Make another
            </Button>
            <Button variant="ghost" className="min-h-11" onClick={onCancel} disabled={busy !== null}>
              Discard
            </Button>
          </div>
        </div>
      )}

      {!draft && error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
