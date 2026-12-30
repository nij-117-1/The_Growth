"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { startThreadAction } from "../actions/threads";
import { MAX_NOTES, MAX_TOPIC, STORY_STYLES } from "../types";
import { AiNote } from "./AiNote";

/** Real starting points, shown as chips. The same examples appear in the empty state. */
const EXAMPLE_TOPICS = ["FastAPI", "Dependency Injection", "Pydantic validation", "Async database sessions"] as const;

export function StartStoryForm() {
  const router = useRouter();
  const [topic, setTopic] = useState("FastAPI");
  const [notes, setNotes] = useState("");
  const [style, setStyle] = useState<(typeof STORY_STYLES)[number]>(STORY_STYLES[0]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await startThreadAction({ topic, notes, style });
        if (result.ok) router.push(`/create/story-sayer/${result.data.id}`);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Your input is kept, so try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold">Start a story</h2>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="space-y-1.5">
          <Label htmlFor="story-topic">Topic</Label>
          <Input id="story-topic" className="h-11" required minLength={2} maxLength={MAX_TOPIC} value={topic} onChange={(e) => setTopic(e.target.value)} disabled={pending} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="story-style">Story style</Label>
          <Select value={style} onValueChange={(v) => setStyle(v as typeof style)} disabled={pending}>
            <SelectTrigger id="story-style" className="w-full data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STORY_STYLES.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Example topics">
        <span className="text-xs text-muted-foreground">Try:</span>
        {EXAMPLE_TOPICS.map((example) => (
          <Button key={example} type="button" variant="outline" size="sm" aria-pressed={topic === example} onClick={() => setTopic(example)} disabled={pending} className="max-w-full whitespace-normal">
            {example}
          </Button>
        ))}
      </div>
      <details>
        <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-medium">Add your own notes (optional)</summary>
        <Label htmlFor="story-notes" className="sr-only">Notes the facts should come from</Label>
        <Textarea id="story-notes" rows={5} maxLength={MAX_NOTES} placeholder="Paste notes or docs. The facts in the story will come from them." value={notes} onChange={(e) => setNotes(e.target.value)} disabled={pending} />
      </details>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="h-11 sm:h-11 w-full gap-2 sm:w-auto md:h-8" disabled={pending}>
        {pending ? <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden /> : <Wand2 className="size-4" aria-hidden />}
        {pending ? "Writing chapter 1…" : "Tell me the story"}
      </Button>
      {pending && <p role="status" className="sr-only">Writing chapter 1</p>}
      <AiNote />
    </form>
  );
}
