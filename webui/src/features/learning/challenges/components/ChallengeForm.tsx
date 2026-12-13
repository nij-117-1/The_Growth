// src/features/learning/challenges/components/ChallengeForm.tsx
/** The Challenge Giver form: topic, type, level, time, count, and optional instructions. */
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { Textarea } from "@/components/ui/textarea";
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
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Button
              key={String(option.value)}
              type="button"
              size="sm"
              variant={selected ? "default" : "outline"}
              className="h-11 rounded-full sm:h-7"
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

export function ChallengeFormBody({ giver }: { giver: ChallengeGiverState }) {
  const { form, pending, update } = giver;

  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="grid gap-1.5">
          <Label htmlFor="ch-topic">Topic or skill</Label>
          <Input
            id="ch-topic"
            className="h-11 sm:h-8"
            placeholder="e.g. Python list comprehensions"
            value={form.topic}
            disabled={pending}
            maxLength={TOPIC_MAX}
            onChange={(event) => update("topic", event.target.value)}
          />
        </div>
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
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label>Number of challenges</Label>
            <span className="text-sm tabular-nums text-muted-foreground">{form.numChallenges}</span>
          </div>
          <Slider
            min={1}
            max={MAX_CHALLENGES}
            step={1}
            value={[form.numChallenges]}
            disabled={pending}
            aria-label="Number of challenges"
            onValueChange={(value) => update("numChallenges", Array.isArray(value) ? value[0] : value)}
          />
        </div>
        <OptionalFields>
          <div className="grid gap-1.5">
            <Label htmlFor="ch-instructions">Instructions (optional)</Label>
            <Textarea
              id="ch-instructions"
              placeholder="e.g. Use only the standard library"
              value={form.instructions}
              disabled={pending}
              maxLength={INSTRUCTIONS_MAX}
              onChange={(event) => update("instructions", event.target.value)}
            />
          </div>
        </OptionalFields>
      </CardContent>
    </Card>
  );
}
