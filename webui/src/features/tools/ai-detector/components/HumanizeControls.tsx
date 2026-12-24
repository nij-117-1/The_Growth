/** Tone, optional instructions, and the button that rewrites the text. */
"use client";

import { useId } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AiDetectorWizard } from "../hooks/useAiDetectorWizard";
import { TONE_OPTIONS } from "../types";

interface HumanizeControlsProps {
  wizard: AiDetectorWizard;
  label: string;
  /** Improve the latest rewrite instead of starting from the checked text. */
  again: boolean;
}

export function HumanizeControls({ wizard, label, again }: HumanizeControlsProps) {
  const id = useId();
  const pending = wizard.humanize.isPending;

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        wizard.runRewrite(again);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-tone`}>Tone</Label>
        <Select value={wizard.tone} onValueChange={(tone) => wizard.patch({ tone })} disabled={wizard.isBusy}>
          <SelectTrigger id={`${id}-tone`} className="w-full data-[size=default]:h-11 sm:w-40 lg:data-[size=default]:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TONE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value} className="max-lg:min-h-11">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <Label htmlFor={`${id}-instructions`}>Instructions (optional)</Label>
        <Input
          id={`${id}-instructions`}
          className="h-11 lg:h-9"
          placeholder="Keep it under 100 words…"
          maxLength={2000}
          value={wizard.instructions}
          onChange={(event) => wizard.patch({ instructions: event.target.value })}
          disabled={wizard.isBusy}
        />
      </div>
      <Button type="submit" className="h-11 gap-2 lg:h-9" disabled={wizard.isBusy} variant={again ? "outline" : "default"}>
        {pending ? (
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
        ) : (
          <Wand2 className="h-4 w-4" aria-hidden />
        )}
        {pending ? "Rewriting…" : label}
      </Button>
    </form>
  );
}
