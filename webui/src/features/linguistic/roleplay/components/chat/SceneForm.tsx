/**
 * Left column of the Roleplay Chat: choose or describe a scene, then adjust the character and level.
 */
"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Dices, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { cefrLevelOptions } from "@/features/linguistic/language-tester/lib/options";
import type { CefrLevel } from "@/features/linguistic/language-tester/types";
import { RANDOM_SCENARIOS } from "../../lib/scenarios";
import { HINT_MAX, INSTRUCTIONS_MAX, PERSONA_MAX, roleLabel } from "../../lib/scene";
import type { RoleRecord } from "../../types";

interface SceneFormProps {
  languageBar: ReactNode;
  persona: string;
  level: CefrLevel;
  instructions: string;
  /** Null while the saved personas load. */
  roles: RoleRecord[] | null;
  disabled: boolean;
  generating: boolean;
  status: string | null;
  error: string | null;
  /** The "describe your own" text. Held by the page, so closing the phone sheet keeps it. */
  hint: string;
  onHintChange: (value: string) => void;
  onPick: (title: string, prompt: string) => void;
  onSurprise: () => void;
  onGenerate: (hint: string) => void;
  onPersonaChange: (value: string) => void;
  onLevelChange: (value: CefrLevel) => void;
  onInstructionsChange: (value: string) => void;
}

const TRIGGER = "w-full data-[size=default]:h-11 md:data-[size=default]:h-8";

export function SceneForm(props: SceneFormProps) {
  const { roles, disabled, hint } = props;

  const handlePick = (value: string) => {
    const index = Number(value.slice(2));
    if (value.startsWith("b:")) {
      const scenario = RANDOM_SCENARIOS[index];
      if (scenario) props.onPick(scenario.title, scenario.systemPrompt);
    } else {
      const role = roles?.[index];
      if (role) props.onPick(roleLabel(role.name), role.prompt);
    }
  };

  return (
    <div className="space-y-4">
      {props.languageBar}

      <div className="space-y-3 rounded-lg border border-border bg-card p-3">
        <div className="space-y-1.5">
          <Label htmlFor="scene-picker" className="text-sm font-medium">Scene</Label>
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <Select value="" onValueChange={handlePick} disabled={disabled}>
                <SelectTrigger id="scene-picker" className={TRIGGER}>
                  <SelectValue placeholder="Choose a scene" />
                </SelectTrigger>
                <SelectContent>
                  {roles && roles.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>My personas</SelectLabel>
                      {roles.map((role, index) => (
                        <SelectItem key={role.name} value={`r:${index}`} className="max-md:min-h-11">{roleLabel(role.name)}</SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  <SelectGroup>
                    <SelectLabel>Everyday scenes</SelectLabel>
                    {RANDOM_SCENARIOS.map((scenario, index) => (
                      <SelectItem key={scenario.title} value={`b:${index}`} className="max-md:min-h-11">{scenario.title}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-11 shrink-0 md:h-8"
              onClick={props.onSurprise}
              disabled={disabled}
            >
              <Dices aria-hidden="true" />
              Surprise me
            </Button>
          </div>
          <Button asChild variant="link" size="sm" className="h-11 px-0 md:h-8">
            <Link href="/linguistic/roleplay/roles">Manage my personas</Link>
          </Button>
        </div>

        <details className="group border-t border-border pt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring md:min-h-8 [&::-webkit-details-marker]:hidden">
            Describe your own with AI
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
          </summary>
          <form
            className="space-y-2 pt-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!disabled) props.onGenerate(hint.trim());
            }}
          >
            <InputField
              className="h-11 md:h-8"
              label="Or describe your own (optional)"
              htmlFor="scenario_hint"
              placeholder="e.g. returning a broken kettle"
              hint="Sent to the AI model, which writes the scene. Empty gives a new one."
              maxLength={HINT_MAX}
              value={hint}
              onChange={(event) => props.onHintChange(event.target.value)}
              disabled={disabled}
            />
            <Button type="submit" variant="outline" className="h-11 w-full md:h-8" disabled={disabled}>
              <Sparkles aria-hidden="true" />
              {props.generating ? "Writing the scene…" : "Create scene with AI"}
            </Button>
          </form>
        </details>
        {props.status && !props.error && (
          <p role="status" className="text-xs text-muted-foreground">{props.status}</p>
        )}
        {props.error && <p role="alert" className="text-xs text-destructive">{props.error}</p>}
      </div>

      <details className="group rounded-lg border border-border bg-card p-3" open={!props.persona.trim() || undefined}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring md:min-h-8 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 space-y-0.5">
            <span className="block">Character</span>
            {props.persona.trim() && (
              <span dir="auto" className="block truncate text-xs font-normal text-muted-foreground group-open:hidden">
                {props.persona.trim()}
              </span>
            )}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
        </summary>
        <div className="pt-2">
          <TextareaField
            label="Who you are talking to"
            htmlFor="system_prompt"
            placeholder="e.g. You are a grumpy Parisian waiter."
            hint="Edit freely. Sent to the AI with every line; changes apply from your next one."
            maxLength={PERSONA_MAX}
            value={props.persona}
            onChange={(event) => props.onPersonaChange(event.target.value)}
            disabled={disabled}
          />
        </div>
      </details>
      <div className="space-y-1.5">
        <Label htmlFor="level" className="text-sm font-medium">Your level</Label>
        <Select value={props.level} onValueChange={(value) => props.onLevelChange(value as CefrLevel)} disabled={disabled}>
          <SelectTrigger id="level" className={TRIGGER}>
            <SelectValue placeholder="Select a level" />
          </SelectTrigger>
          <SelectContent>
            {cefrLevelOptions.map((option) => (
              <SelectItem key={option.value} value={option.value} className="max-md:min-h-11">{option.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <OptionalFields>
        <TextareaField
          label="Extra instructions"
          htmlFor="additional_instructions"
          placeholder="e.g. Speak slowly and use simple words."
          maxLength={INSTRUCTIONS_MAX}
          value={props.instructions}
          onChange={(event) => props.onInstructionsChange(event.target.value)}
          disabled={disabled}
        />
      </OptionalFields>
    </div>
  );
}
