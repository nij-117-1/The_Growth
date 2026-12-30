// src/features/practice/debate/components/results/PersonaCard.tsx
/**
 * A single debater persona (Pro or Con) with an editor dialog. The profile can
 * be edited at any point during the game — before the first turn or in between
 * turns — and the persona can also be regenerated with AI from the persona form.
 */
"use client";

import { useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Pencil, RefreshCw } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { SIDE_NAME } from "../../lib/options";
import { rhetoricalStances, type DebateSide, type PersonaProfile, type RhetoricalStance } from "../../types";

interface PersonaCardProps {
  side: DebateSide;
  persona: PersonaProfile;
  regenPending: boolean;
  onSave: (persona: PersonaProfile) => void;
  onRegenerate: () => void;
}

export function PersonaCard({
  side,
  persona,
  regenPending,
  onSave,
  onRegenerate,
}: PersonaCardProps) {
  const [open, setOpen] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState(persona.persona_name);
  const [stance, setStance] = useState<RhetoricalStance>(persona.overall_stance);
  const [priorities, setPriorities] = useState(persona.strategic_priorities.join("\n"));
  const [coreValues, setCoreValues] = useState(persona.core_values.join("\n"));
  const [quirks, setQuirks] = useState(persona.linguistic_quirks.join("\n"));
  const [systemPrompt, setSystemPrompt] = useState(persona.system_prompt);

  const isPro = side === "pro";
  const accent = isPro ? "border-success/30" : "border-destructive/30";

  const openDialog = () => {
    setName(persona.persona_name);
    setStance(persona.overall_stance);
    setPriorities(persona.strategic_priorities.join("\n"));
    setCoreValues(persona.core_values.join("\n"));
    setQuirks(persona.linguistic_quirks.join("\n"));
    setSystemPrompt(persona.system_prompt);
    setOpen(true);
  };

  const toList = (raw: string) =>
    raw
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

  const save = () => {
    onSave({
      persona_name: name.trim() || persona.persona_name,
      overall_stance: stance,
      strategic_priorities: toList(priorities),
      core_values: toList(coreValues),
      linguistic_quirks: toList(quirks),
      system_prompt: systemPrompt.trim() || persona.system_prompt,
    });
    setOpen(false);
  };

  return (
    <>
      <Card className={cn("h-full", accent)}>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge
                className={cn(
                  isPro
                    ? "border-success/30 bg-success/10 text-foreground"
                    : "border-destructive/30 bg-destructive/10 text-foreground"
                )}
              >
                {SIDE_NAME[side]}
              </Badge>
              <p className="text-sm font-semibold">{persona.persona_name}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                ref={editButton}
                type="button"
                variant="outline"
                size="sm"
                className="h-11 lg:h-7 gap-1.5 max-sm:size-11 max-sm:px-0"
                aria-label="Edit persona"
                title="Edit persona"
                disabled={regenPending}
                onClick={openDialog}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span className="max-sm:sr-only">Edit</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 lg:h-7 gap-1.5 max-sm:size-11 max-sm:px-0"
                aria-label="Regenerate persona"
                title="Regenerate persona"
                disabled={regenPending}
                onClick={onRegenerate}
              >
                {regenPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span className="max-sm:sr-only">Regenerate</span>
              </Button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground">Stance</p>
            <p className="text-sm capitalize">{persona.overall_stance}</p>
          </div>
          <details className="group rounded-md border">
            <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:min-h-8">
              Priorities, values and quirks
              <span className="ml-auto text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
            </summary>
            <div className="space-y-3 px-3 pb-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">Strategic priorities</p>
                <ul className="list-inside list-disc text-sm text-muted-foreground">
                  {persona.strategic_priorities.map((item) => (
                    <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">Core values</p>
                <ul className="list-inside list-disc text-sm text-muted-foreground">
                  {persona.core_values.map((item) => (
                    <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">Linguistic quirks</p>
                <ul className="list-inside list-disc text-sm text-muted-foreground">
                  {persona.linguistic_quirks.map((item) => (
                    <li key={item}><MarkdownContent content={item} listen={false} className="text-sm" /></li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-h-[calc(100%-2rem)] overflow-y-auto max-sm:max-h-[calc(100dvh-1rem)] sm:max-w-lg"
          // Closing the editor (Escape, Cancel or Save) returns focus to the Edit button, not to the page top.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            editButton.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              Edit {SIDE_NAME[side]} persona
            </DialogTitle>
            <DialogDescription>
              Changes apply immediately and affect every AI-generated turn for this side.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor={`persona_name_${side}`}>Name</Label>
              <VoiceInput
                className="md:h-11 md:text-base lg:h-8 lg:text-sm"
                id={`persona_name_${side}`}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`persona_stance_${side}`}>Overall stance</Label>
              <Select value={stance} onValueChange={(value) => setStance(value as RhetoricalStance)}>
                <SelectTrigger id={`persona_stance_${side}`} className="h-11 w-full md:data-[size=default]:h-11 lg:data-[size=default]:h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {rhetoricalStances.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item.charAt(0).toUpperCase() + item.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`persona_priorities_${side}`}>Strategic priorities</Label>
              <VoiceTextarea
                id={`persona_priorities_${side}`}
                value={priorities}
                onChange={(event) => setPriorities(event.target.value)}
                placeholder="One per line"
                className="min-h-16 resize-none bg-transparent md:text-base lg:text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`persona_values_${side}`}>Core values</Label>
              <VoiceTextarea
                id={`persona_values_${side}`}
                value={coreValues}
                onChange={(event) => setCoreValues(event.target.value)}
                placeholder="One per line"
                className="min-h-16 resize-none bg-transparent md:text-base lg:text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`persona_quirks_${side}`}>Linguistic quirks</Label>
              <VoiceTextarea
                id={`persona_quirks_${side}`}
                value={quirks}
                onChange={(event) => setQuirks(event.target.value)}
                placeholder="One per line"
                className="min-h-16 resize-none bg-transparent md:text-base lg:text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`persona_prompt_${side}`}>System prompt</Label>
              <VoiceTextarea
                id={`persona_prompt_${side}`}
                value={systemPrompt}
                onChange={(event) => setSystemPrompt(event.target.value)}
                className="min-h-32 resize-none bg-transparent md:text-base lg:text-sm"
              />
            </div>
          </div>

          <DialogFooter className="max-sm:sticky max-sm:-bottom-4 max-sm:z-10 max-sm:bg-muted">
            {/* Regenerating replaces the persona, so close the dialog. Otherwise Save would write the
                old text back over the new persona. */}
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-1.5 sm:h-11 lg:h-8"
              disabled={regenPending}
              onClick={() => {
                setOpen(false);
                onRegenerate();
              }}
            >
              {regenPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Regenerate with AI
            </Button>
            <Button type="button" className="h-11 sm:h-11 lg:h-8" onClick={save}>
              Save persona
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
