// src/features/learning/challenges/components/ChallengeForm.tsx
/** The Challenge Giver form: topic, type, level, time, count, and optional instructions. */
"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { Slider as SliderPrimitive } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ChallengeGiverState } from "../hooks/useChallengeGiver";
import { challengeLevelOptions, challengeTimeOptions, challengeTypeOptions, type ChoiceItem } from "../options";
import { INSTRUCTIONS_MAX, MAX_CHALLENGES, TOPIC_MAX } from "../lib/validate";

function ChoiceGroup<T extends string | number>({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: ChoiceItem<T>[];
  value: T;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <div
        className={cn("flex flex-wrap gap-2 max-md:grid", options.length === 4 && typeof options[0]?.value === "number" ? "max-md:grid-cols-4" : options.length === 3 ? "max-md:grid-cols-3" : "max-md:grid-cols-2")}
        role="group"
        aria-label={label}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Button
              key={String(option.value)}
              type="button"
              size="sm"
              variant={selected ? "default" : "outline"}
              className="h-11 sm:h-11 rounded-full md:h-7 max-md:h-auto max-md:min-h-11 max-md:px-1 max-md:whitespace-normal"
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Number of challenges. The shared Slider puts its aria-label on the track, not on the thumb that
 * takes focus, so this uses the Radix primitive directly. The thumb is named by the visible label
 * and described by the visible value, and it announces its value text.
 */
function CountSlider({ value, disabled, onChange }: { value: number; disabled?: boolean; onChange: (value: number) => void }) {
  const id = useId();
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const valueText = `${value} ${value === 1 ? "challenge" : "challenges"}`;
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <Label id={labelId}>Number of challenges</Label>
        <span id={valueId} className="text-sm tabular-nums text-muted-foreground">
          {valueText}
        </span>
      </div>
      <SliderPrimitive.Root
        min={1}
        max={MAX_CHALLENGES}
        step={1}
        value={[value]}
        disabled={disabled}
        onValueChange={(next) => onChange(next[0] ?? value)}
        className="relative flex w-full touch-none items-center py-2 select-none data-disabled:opacity-50"
      >
        <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-full bg-muted">
          <SliderPrimitive.Range className="absolute h-full bg-primary" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-labelledby={labelId}
          aria-describedby={valueId}
          aria-valuetext={valueText}
          className="relative block size-4 shrink-0 rounded-full border border-ring bg-background ring-ring/50 transition-[box-shadow] after:absolute after:-inset-3.5 focus-visible:ring-3 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50"
        />
      </SliderPrimitive.Root>
    </div>
  );
}

/** Real starting points shown while the topic is empty, so a new user can tap one and generate. */
const TOPIC_EXAMPLES = ["Python list comprehensions", "SQL joins", "Git rebase"];

/** One line that says what the batch will be, so the learner can see it without opening Tune. */
function settingsSummary(form: ChallengeGiverState["form"]): string {
  const type = challengeTypeOptions.find((option) => option.value === form.challengeType)?.label ?? form.challengeType;
  const level = challengeLevelOptions.find((option) => option.value === form.skillLevel)?.label ?? form.skillLevel;
  const time = challengeTimeOptions.find((option) => option.value === form.timeMinutes)?.label ?? `${form.timeMinutes} min`;
  const count = `${form.numChallenges} ${form.numChallenges === 1 ? "challenge" : "challenges"}`;
  const extra = form.instructions.trim() !== "" ? " · custom instructions" : "";
  return `${type} · ${level} · ${time} · ${count}${extra}`;
}

export function ChallengeFormBody({ giver }: { giver: ChallengeGiverState }) {
  const { form, pending, update } = giver;
  const topicBlank = form.topic.trim() === "";

  return (
    <Card>
      <CardContent className="space-y-4 max-md:px-3">
        <div className="grid gap-1.5">
          <Label htmlFor="ch-topic">Topic or skill</Label>
          <VoiceInput
            id="ch-topic"
            className="h-11 sm:h-11 md:h-8"
            placeholder="e.g. Python list comprehensions"
            value={form.topic}
            disabled={pending}
            maxLength={TOPIC_MAX}
            aria-describedby={topicBlank ? "ch-topic-hint" : undefined}
            onChange={(event) => update("topic", event.target.value)}
          />
          {topicBlank ? (
            <div id="ch-topic-hint" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Add a topic or skill to enable Give challenges. Try:</span>
              {TOPIC_EXAMPLES.map((example) => (
                <Button
                  key={example}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-11 rounded-full md:h-7"
                  disabled={pending}
                  onClick={() => update("topic", example)}
                >
                  {example}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
        {/* The defaults suit most first runs. Tune is one tap away and its summary shows the current choice. */}
        <details className="group rounded-md border">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md px-3 py-2 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <span className="block font-semibold">Tune the challenges</span>
              <span className="block text-xs text-muted-foreground">{settingsSummary(form)}</span>
            </span>
            <ChevronDown className="size-4 shrink-0 transition-transform motion-reduce:transition-none group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-5 border-t p-3 max-md:space-y-4">
            <ChoiceGroup
              label="Challenge type"
              options={challengeTypeOptions}
              value={form.challengeType}
              disabled={pending}
              onChange={(value) => update("challengeType", value)}
            />
            <ChoiceGroup
              label="Skill level"
              options={challengeLevelOptions}
              value={form.skillLevel}
              disabled={pending}
              onChange={(value) => update("skillLevel", value)}
            />
            <ChoiceGroup
              label="Time available"
              options={challengeTimeOptions}
              value={form.timeMinutes}
              disabled={pending}
              onChange={(value) => update("timeMinutes", value)}
            />
            <CountSlider value={form.numChallenges} disabled={pending} onChange={(value) => update("numChallenges", value)} />
            <div className="grid gap-1.5">
              <Label htmlFor="ch-instructions">Instructions (optional)</Label>
              <VoiceTextarea
                id="ch-instructions"
                placeholder="e.g. Use only the standard library"
                value={form.instructions}
                disabled={pending}
                maxLength={INSTRUCTIONS_MAX}
                onChange={(event) => update("instructions", event.target.value)}
              />
            </div>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
