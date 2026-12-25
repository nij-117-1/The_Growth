/** Level and goal inputs, shared by first-run setup and the hub. */
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEVEL_OPTIONS } from "../lib/levels";
import { GOAL_MAX } from "../lib/profiles";
import type { Level } from "../types";

interface Props {
  level: Level;
  goal: string;
  disabled: boolean;
  onLevelChange: (level: Level) => void;
  onGoalChange: (goal: string) => void;
}

export function LearningFields({ level, goal, disabled, onLevelChange, onGoalChange }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="learner-level">My level</Label>
        <Select value={level} onValueChange={(value) => onLevelChange(value as Level)} disabled={disabled}>
          <SelectTrigger id="learner-level" className="w-full data-[size=default]:h-11 md:data-[size=default]:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LEVEL_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="learner-goal">My goal (optional)</Label>
        <Input
          id="learner-goal"
          className="h-11 md:h-9"
          placeholder="e.g. speak with my team at work"
          maxLength={GOAL_MAX}
          value={goal}
          disabled={disabled}
          onChange={(event) => onGoalChange(event.target.value)}
        />
      </div>
    </div>
  );
}
