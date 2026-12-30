// src/features/practice/debate/components/fields/DebateTopicField.tsx
/**
 * Debate topic: a free-text box with three shortcuts. "Surprise me" picks a preset (no AI call),
 * "Sharpen" rewrites the typed topic into an arguable claim, and "Suggest" lists AI ideas.
 */
"use client";

import { useState } from "react";
import { Dices, Lightbulb, RefreshCw, Sparkles } from "lucide-react";
import { useController, type Control } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { improveDebateTopicAction, suggestDebateTopicsAction } from "../../actions";
import { unwrapAction } from "@/lib/action-result";
import { DEBATE_TOPIC_PRESETS, RANDOM_VALUE } from "../../lib/options";
import type {
  ImproveTopicResponse,
  PersonaFormValues,
  TopicSuggestionsRequest,
  TopicSuggestionsResponse,
} from "../../types";

/** Cap on topics sent back as "avoid" so the request stays small. */
const MAX_SHOWN = 80;
const PANEL_ID = "debate_topic_panel";
const ERROR_ID = "debate_topic_error";

export function DebateTopicField({
  control,
  disabled,
}: {
  control: Control<PersonaFormValues>;
  disabled?: boolean;
}) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name: "topic" });
  // Drafts saved with the old "Random topic" entry hold a marker. It is resolved on submit.
  const topic = value === RANDOM_VALUE ? "" : value;
  const error = fieldState.error?.message;

  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState("");
  const [ideas, setIdeas] = useState<{ id: string; text: string }[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  const [previous, setPrevious] = useState<{ from: string; to: string } | null>(null);

  const suggest = useToolRequest<TopicSuggestionsRequest, TopicSuggestionsResponse>({
    run: (input) => suggestDebateTopicsAction(input).then(unwrapAction),
    onSuccess: (result) => {
      setIdeas(result.topics);
      setShown((prev) => [...prev, ...result.topics.map((item) => item.text)].slice(-MAX_SHOWN));
    },
  });

  const improve = useToolRequest<string, ImproveTopicResponse>({
    run: (value) => improveDebateTopicAction({ topic: value }).then(unwrapAction),
    onSuccess: (result, from) => {
      setPrevious({ from, to: result.topic });
      onChange(result.topic);
    },
  });

  const surprise = () => {
    const others = DEBATE_TOPIC_PRESETS.filter((item) => item !== topic);
    onChange(others[Math.floor(Math.random() * others.length)]);
  };

  const getIdeas = () =>
    suggest.execute({
      direction: direction.trim() || undefined,
      avoid: [...DEBATE_TOPIC_PRESETS, ...shown].slice(-100),
    });

  const chip = "h-11 gap-1.5 max-sm:gap-1 max-sm:px-1.5 max-sm:text-xs lg:h-8";

  return (
    <div className="space-y-2">
      <Label htmlFor="debate_topic" className="text-sm font-semibold">
        What do you want to argue about?
      </Label>
      <VoiceTextarea
        id="debate_topic"
        ref={ref}
        value={topic}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        disabled={disabled}
        maxLength={300}
        rows={2}
        placeholder="e.g. A four-day work week should be the norm"
        aria-invalid={!!error}
        aria-describedby={error ? ERROR_ID : undefined}
        className="min-h-16 resize-none bg-transparent md:text-base lg:text-sm"
      />
      {error && (
        <p id={ERROR_ID} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" className={chip} onClick={surprise} disabled={disabled}>
          <Dices className="h-3.5 w-3.5" aria-hidden />
          Surprise me
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={chip}
          onClick={() => setOpen((value) => !value)}
          disabled={disabled}
          aria-expanded={open}
          aria-controls={open ? PANEL_ID : undefined}
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden />
          Suggest topics
        </Button>
        {topic.trim().length >= 3 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={chip}
            onClick={() => improve.execute(topic.trim())}
            disabled={disabled || improve.isPending}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            {improve.isPending ? "Sharpening…" : "Sharpen"}
          </Button>
        )}
        {previous && previous.to === topic && (
          <Button type="button" variant="ghost" size="sm" className={chip} onClick={() => onChange(previous.from)}>
            Undo
          </Button>
        )}
      </div>
      {improve.error && (
        <p role="alert" className="text-xs text-destructive">
          {improve.error}
        </p>
      )}

      {open && (
        <div id={PANEL_ID} className="space-y-3 rounded-md border p-3">
          <div className="flex gap-2">
            <Input
              aria-label="What should the ideas be about? (optional)"
              value={direction}
              onChange={(event) => setDirection(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                if (!suggest.isPending) getIdeas();
              }}
              placeholder="About… (optional)"
              maxLength={200}
              disabled={disabled}
              className="h-11 md:h-11 md:text-base lg:h-8 lg:text-sm"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={getIdeas}
              disabled={disabled || suggest.isPending}
              className="h-11 shrink-0 gap-1.5 lg:h-8"
            >
              {ideas.length > 0 && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
              {suggest.isPending ? "Thinking…" : ideas.length > 0 ? "More" : "Get ideas"}
            </Button>
          </div>
          {suggest.error && (
            <p role="alert" className="text-xs text-destructive">
              {suggest.error}
            </p>
          )}
          <p role="status" className="sr-only">
            {ideas.length > 0 ? `${ideas.length} topic ideas ready` : ""}
          </p>
          {ideas.length > 0 && (
            <ul className="flex flex-col gap-1.5" aria-label="Suggested topics (AI-generated)">
              {ideas.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(item.text);
                      setOpen(false);
                    }}
                    disabled={disabled}
                    className="min-h-11 w-full rounded-md border px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 lg:min-h-0"
                  >
                    {item.text}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
