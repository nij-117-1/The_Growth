/**
 * The topic part of the setup form: one field, a few examples, and an AI suggestion that uses
 * whatever is already typed as its starting idea (with Undo).
 */
"use client";

import { useState, useTransition } from "react";
import { Sparkles, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { InputField } from "@/features/learning/explainer/components/fields";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { lessonTopicAction } from "../../actions/tutor";
import type { CefrLevel } from "@/features/linguistic/language-tester/types";

/** Matches the server schema in types/index.ts. */
const MAX_TOPIC_CHARS = 200;

const EXAMPLE_TOPICS = [
  "Greeting someone and introducing yourself",
  "Ordering food in a café",
  "Talking about what you did yesterday",
  "Asking for directions",
] as const;

interface LessonSetupFieldsProps {
  toolId: string;
  topic: string;
  level: CefrLevel;
  disabled: boolean;
  onTopicChange: (topic: string) => void;
}

export function LessonSetupFields({ toolId, topic, level, disabled, onTopicChange }: LessonSetupFieldsProps) {
  const [isSuggesting, startSuggesting] = useTransition();
  const [failure, setFailure] = useState<string | null>(null);
  /** The suggestion and what it replaced. Undo is offered only while the field still shows it. */
  const [suggestion, setSuggestion] = useState<{ previous: string; next: string } | null>(null);
  const canUndo = suggestion !== null && suggestion.next === topic;

  function suggest() {
    setFailure(null);
    startSuggesting(async () => {
      const done = trackSessionWork(toolId);
      try {
        const result = await lessonTopicAction({ hint: topic.trim(), level });
        if (!result.ok) {
          setFailure(result.error);
          return;
        }
        const next = result.data.topic.slice(0, MAX_TOPIC_CHARS);
        setSuggestion({ previous: topic, next });
        onTopicChange(next);
      } catch {
        setFailure("Could not reach the server. Try again.");
      } finally {
        done();
      }
    });
  }

  return (
    <div className="space-y-2">
      <InputField
        className="h-11 md:h-9"
        label="What do you want to learn?"
        htmlFor="topic"
        placeholder="e.g. past tense, ordering food, particles"
        maxLength={MAX_TOPIC_CHARS}
        value={topic}
        onChange={(event) => onTopicChange(event.target.value)}
        disabled={disabled || isSuggesting}
        enterKeyHint="go"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 md:h-8"
          onClick={suggest}
          disabled={disabled || isSuggesting}
        >
          <Sparkles aria-hidden="true" />
          {isSuggesting ? "Suggesting…" : topic.trim() ? "Sharpen this topic with AI" : "Suggest a topic with AI"}
        </Button>
        {canUndo && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-11 md:h-8"
            onClick={() => {
              onTopicChange(suggestion.previous);
              setSuggestion(null);
            }}
          >
            <Undo2 aria-hidden="true" />
            Undo
          </Button>
        )}
      </div>
      {failure && (
        <p role="alert" className="text-xs text-destructive">
          {failure}
        </p>
      )}
      <p role="status" className="sr-only">
        {canUndo ? `Suggested topic: ${topic}` : ""}
      </p>
      {!topic.trim() && (
        // Phones: one swipeable row, so the level and the Start button stay near the topic field.
        <div
          role="group"
          aria-label="Example topics"
          className="flex flex-wrap gap-2 max-md:flex-nowrap max-md:overflow-x-auto max-md:py-1 max-md:pl-1 max-md:pr-8 max-md:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]"
        >
          {EXAMPLE_TOPICS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onTopicChange(example)}
              disabled={disabled || isSuggesting}
              className={cn(
                "min-h-11 rounded-full border border-border px-3 text-left text-xs text-muted-foreground md:min-h-8 max-md:shrink-0 max-md:whitespace-nowrap max-md:text-sm",
                "outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
              )}
            >
              {example}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
