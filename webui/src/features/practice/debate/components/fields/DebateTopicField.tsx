// src/features/practice/debate/components/fields/DebateTopicField.tsx
/**
 * Debate topic picker. A dropdown offers preset topics, "Random topic", and
 * "Other / Custom" (free text). "Suggest topics" opens a panel that first asks
 * for an optional direction, then shows AI ideas. The user can improve a
 * selected idea with AI, edit it, and finalize it into the topic field, either
 * alone or with a build of the persona.
 */

"use client";

import { useState } from "react";
import { Check, RefreshCw, Sparkles, Swords } from "lucide-react";
import { useWatch, type Control } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { improveDebateTopicAction, suggestDebateTopicsAction } from "../../actions";
import { DEBATE_TOPIC_PRESETS, debateTopicOptions } from "../../lib/options";
import type {
  ImproveTopicResponse,
  PersonaFormValues,
  TopicSuggestionsRequest,
  TopicSuggestionsResponse,
} from "../../types";

interface IdeaItem {
  id: string;
  text: string;
}

/** Cap on topics sent back as "avoid" so the request stays small. */
const MAX_SHOWN = 80;
const PANEL_ID = "debate_topic_panel";

interface DebateTopicFieldProps {
  control: Control<PersonaFormValues>;
  error?: string;
  disabled?: boolean;
  /** Receives the finalized topic. `build` is true when the user chose "Finalize and build". */
  onFinalize: (topic: string, build: boolean) => void;
}

export function DebateTopicField({ control, error, disabled, onFinalize }: DebateTopicFieldProps) {
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState("");
  const [batchId, setBatchId] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<IdeaItem[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const currentTopic = useWatch({ control, name: "topic" });

  const suggest = useToolRequest<TopicSuggestionsRequest, TopicSuggestionsResponse>({
    run: suggestDebateTopicsAction,
    onSuccess: (result) => {
      setBatchId(result.batchId);
      setIdeas(result.topics);
      setShown((prev) => [...prev, ...result.topics.map((item) => item.text)].slice(-MAX_SHOWN));
      setSelectedId(null);
    },
  });

  const improve = useToolRequest<{ topic: string; direction?: string }, ImproveTopicResponse>({
    run: improveDebateTopicAction,
    onSuccess: (result) => {
      setDraft(result.topic);
      // Replace the selected idea with its improved version, so the list stays current.
      if (selectedId) {
        setIdeas((prev) => prev.map((item) => (item.id === selectedId ? { id: result.id, text: result.topic } : item)));
        setSelectedId(result.id);
      }
    },
  });

  const cleanDirection = direction.trim() || undefined;
  const draftText = draft.trim();
  const busy = suggest.isPending || improve.isPending;

  const handleGetIdeas = () => {
    suggest.execute({
      direction: cleanDirection,
      avoid: [...DEBATE_TOPIC_PRESETS, ...shown].slice(-100),
    });
  };

  const handlePick = (item: IdeaItem) => {
    setDraft(item.text);
    setSelectedId(item.id);
  };

  const handleImprove = () => {
    improve.execute({ topic: draftText, direction: cleanDirection });
  };

  const handleFinalize = (build: boolean) => {
    onFinalize(draftText, build);
    setOpen(false);
  };

  return (
    <div className="space-y-2">
      <CustomSelectField
        label="Debate Topic"
        name="topic"
        htmlFor="debate_topic"
        control={control}
        options={debateTopicOptions}
        disabled={disabled}
        error={error}
        placeholder="Choose a topic"
        customPlaceholder="Type your own debate topic"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Not sure what to argue?</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 gap-1.5 px-2 text-xs sm:h-7 sm:min-h-0"
          onClick={() => setOpen((value) => !value)}
          disabled={disabled}
          aria-expanded={open}
          aria-controls={open ? PANEL_ID : undefined}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          {open ? "Hide suggestions" : "Suggest topics"}
        </Button>
      </div>

      {open && (
        <div id={PANEL_ID} className="space-y-3 rounded-md border p-3">
          <p className="text-xs text-muted-foreground">
            Current topic: <span className="font-medium text-foreground">{currentTopic || "none yet"}</span>
          </p>

          <div className="space-y-1.5">
            <label htmlFor="debate_topic_direction" className="text-sm font-medium">
              What should the ideas be about?{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <div className="flex gap-2">
              <Input
                id="debate_topic_direction"
                value={direction}
                onChange={(event) => setDirection(event.target.value)}
                placeholder="e.g. climate policy, school life, AI at work"
                maxLength={200}
                disabled={busy}
              />
              <Button type="button" size="sm" onClick={handleGetIdeas} disabled={busy} className="h-11 shrink-0 gap-1.5 sm:h-8">
                {batchId ? <RefreshCw className="h-3.5 w-3.5" aria-hidden /> : <Sparkles className="h-3.5 w-3.5" aria-hidden />}
                {suggest.isPending ? "Thinking…" : batchId ? "Re-suggest" : "Get ideas"}
              </Button>
            </div>
            {suggest.error && (
              <p role="alert" className="text-xs text-destructive">
                {suggest.error}
              </p>
            )}
            <p role="status" className="sr-only">
              {batchId && ideas.length > 0 ? `${ideas.length} topic ideas ready` : ""}
            </p>
          </div>

          {batchId && ideas.length > 0 && (
            <ul className="flex flex-col gap-1.5" aria-label="Suggested topics">
              {ideas.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handlePick(item)}
                    disabled={busy}
                    aria-pressed={selectedId === item.id}
                    className={`min-h-11 w-full rounded-md border px-3 py-2 text-left text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 sm:min-h-0 ${
                      selectedId === item.id ? "border-primary bg-muted" : ""
                    }`}
                  >
                    {item.text}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {batchId && (
            <div className="space-y-2">
              <label htmlFor="debate_topic_draft" className="text-sm font-medium">
                Your topic <span className="font-normal text-muted-foreground">(edit before using)</span>
              </label>
              <Input
                id="debate_topic_draft"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Pick an idea above, or type your own"
                maxLength={200}
                disabled={busy}
              />
              {improve.error && (
                <p role="alert" className="text-xs text-destructive">
                  {improve.error}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleImprove}
                  disabled={busy || draftText.length < 3}
                  className="h-11 gap-1.5 sm:h-8"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  {improve.isPending ? "Improving…" : "Improve with AI"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleFinalize(false)}
                  disabled={busy || draftText.length < 5}
                  className="h-11 gap-1.5 sm:h-8"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden />
                  Finalize topic
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleFinalize(true)}
                  disabled={busy || disabled || draftText.length < 5}
                  className="h-11 gap-1.5 sm:h-8"
                >
                  <Swords className="h-3.5 w-3.5" aria-hidden />
                  Finalize and build persona
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
