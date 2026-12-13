"use client";
// src/features/learning/subtopic-lister/components/SubtopicLister.tsx
/**
 * Subtopic Lister. The form comes first, with the topics finished in your roadmaps shown below it.
 * Once subtopics are back, they show as a checklist with Copy and Find more. Kept items stay when
 * more are found. The form and the last result stay in this browser.
 */
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { BookOpen, Check, Copy, ListTree, Pencil, RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { suggestSubtopicsAction } from "../actions";
import { useLocalDraft } from "../hooks/useLocalDraft";
import { DEFAULT_SUBTOPIC_DRAFT, normalizeSubtopicDraft, type SubtopicDraft } from "../lib/draft";
import { keptCount } from "../lib/kept";
import type { LearnedTopic, SubtopicFormValues, SubtopicLevel } from "../types";
import { mergeSubtopicBatch, toggleSubtopicKept } from "../lib/result";
import { DEFAULT_SUBTOPIC_FORM, INSTRUCTIONS_MAX, isSubtopicLevel, SUBTOPIC_DRAFT_KEY, SUBTOPIC_LEVELS, TOPIC_MAX } from "../options";

export function SubtopicLister({ learned }: { learned: LearnedTopic[] }) {
  const [draft, setDraft] = useLocalDraft<SubtopicDraft>(SUBTOPIC_DRAFT_KEY, DEFAULT_SUBTOPIC_DRAFT, normalizeSubtopicDraft);
  const { form, result } = draft;
  const subtopics = result?.subtopics ?? [];
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const showResult = subtopics.length > 0 && !editing;
  const kept = keptCount(subtopics);

  function update<K extends keyof SubtopicFormValues>(key: K, value: SubtopicFormValues[K]) {
    setDraft((prev) => ({ ...prev, form: { ...prev.form, [key]: value } }));
  }

  function suggest() {
    setError(null);
    startTransition(async () => {
      const next = await suggestSubtopicsAction(form);
      if (!next.ok) {
        setError(next.error);
        return;
      }
      setDraft((prev) => ({ ...prev, result: mergeSubtopicBatch(prev.result, next.data) }));
      setEditing(false);
    });
  }

  function toggleKept(index: number) {
    setDraft((prev) => (prev.result ? { ...prev, result: toggleSubtopicKept(prev.result, index) } : prev));
  }

  function reset() {
    setDraft(DEFAULT_SUBTOPIC_DRAFT);
    setError(null);
    setEditing(false);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard.");
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    suggest();
  }

  const plain = subtopics
    .map((item) => {
      const description = item.description.trim();
      return description ? `${item.name}. ${description}` : item.name;
    })
    .join("\n");

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-end gap-1">
        {showResult ? (
          <Button variant="outline" size="icon" aria-label="Edit form" onClick={() => setEditing(true)}>
            <Pencil className="size-4" />
          </Button>
        ) : null}
        <Button variant="ghost" size="icon" aria-label="Reset form and results" onClick={reset}>
          <RotateCcw className="size-4" />
        </Button>
      </div>

      {showResult ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <ListTree className="size-4 text-muted-foreground" />
              Next subtopics
            </h2>
            <Button variant="outline" size="sm" onClick={() => copy(plain)}>
              <Copy className="size-4" />
              Copy subtopics
            </Button>
          </div>

          {kept > 0 ? (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Check className="size-3.5 text-primary" />
              {kept} kept
            </p>
          ) : null}

          <div className="overflow-hidden rounded-lg border bg-card">
            {subtopics.map((item, index) => (
              <button
                key={`${item.name}-${index}`}
                type="button"
                role="checkbox"
                aria-checked={item.kept}
                aria-label={`Keep subtopic ${item.name}`}
                onClick={() => toggleKept(index)}
                className={cn(
                  "flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/60",
                  index > 0 && "border-t",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded border",
                    item.kept ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {item.kept ? <Check className="size-4" /> : null}
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block font-semibold">{item.name}</span>
                  {item.description.trim() !== "" ? (
                    <span className="block text-sm text-muted-foreground">{item.description.trim()}</span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button className="w-full" onClick={suggest} disabled={pending}>
            <Sparkles className="size-4" />
            {pending ? "Finding subtopics…" : "Find more"}
          </Button>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <Card className="gap-4 p-4">
            <div className="space-y-2">
              <Label htmlFor="sl-topic">Topic you learned (optional)</Label>
              <p className="text-xs text-muted-foreground">Leave empty to continue from what you have finished.</p>
              <Input
                id="sl-topic"
                placeholder="e.g. Machine learning"
                value={form.topic}
                maxLength={TOPIC_MAX}
                disabled={pending}
                onChange={(event) => update("topic", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Level</Label>
              <Select
                value={form.level}
                onValueChange={(value) => {
                  if (isSubtopicLevel(value)) update("level", value as SubtopicLevel);
                }}
                disabled={pending}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBTOPIC_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sl-known">What you know so far (optional)</Label>
              <Textarea
                id="sl-known"
                placeholder="e.g. I just finished loops. Or prefer examples over theory."
                value={form.instructions}
                maxLength={INSTRUCTIONS_MAX}
                disabled={pending}
                rows={3}
                onChange={(event) => update("instructions", event.target.value)}
              />
            </div>
          </Card>

          <Card className="gap-3 p-4">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <BookOpen className="size-4 text-muted-foreground" />
              Finished in your roadmaps
            </h2>
            {learned.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing is marked done yet. Tick items off in your roadmaps.</p>
            ) : (
              learned.map((topic) => (
                <div key={topic.subject} className="space-y-2">
                  <p className="font-semibold">{topic.subject}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {topic.items.map((item, index) => (
                      <Badge key={`${item}-${index}`} variant="secondary">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))
            )}
          </Card>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <Button type="submit" className="w-full" disabled={pending}>
            <Sparkles className="size-4" />
            {pending ? "Finding subtopics…" : "Suggest subtopics"}
          </Button>
        </form>
      )}
    </div>
  );
}
