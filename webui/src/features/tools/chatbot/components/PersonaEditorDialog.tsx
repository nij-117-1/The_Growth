"use client";

// src/features/tools/chatbot/components/PersonaEditorDialog.tsx
/** Create or edit a persona. The "Write with AI" box fills the descriptive fields from a short idea. */
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormSection } from "@/components/ui/form-layout";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { generatePersonaDraft } from "../actions";
import { EMPTY_PERSONA_DRAFT, PERSONA_LIMITS, draftFromPersona, parseStarterText, validatePersonaDraft } from "../lib/persona-model";
import type { Persona, PersonaDraft } from "../types";

interface Props {
  persona: Persona | null;
  onCancel: () => void;
  onSave: (draft: PersonaDraft) => Promise<void>;
}

export function PersonaEditorDialog({ persona, onCancel, onSave }: Props) {
  const [draft, setDraft] = useState<PersonaDraft>(persona ? draftFromPersona(persona) : EMPTY_PERSONA_DRAFT);
  const [starterText, setStarterText] = useState((persona?.starters ?? []).join("\n"));
  const [idea, setIdea] = useState("");
  const [writing, setWriting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (changes: Partial<PersonaDraft>) => setDraft((prev) => ({ ...prev, ...changes }));

  const writeWithAi = async () => {
    setWriting(true);
    setError(null);
    const result = await generatePersonaDraft(idea);
    setWriting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    // Only the descriptive fields are filled. Model settings stay as the user set them.
    patch({
      name: result.data.name,
      description: result.data.description,
      avatar: result.data.avatar,
      systemPrompt: result.data.systemPrompt,
      starters: result.data.starters,
    });
    setStarterText(result.data.starters.join("\n"));
    toast.success("Persona written. Review it before saving.");
  };

  const submit = async () => {
    const next: PersonaDraft = { ...draft, starters: parseStarterText(starterText) };
    const problem = validatePersonaDraft(next);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSaving(true);
    await onSave(next);
    setSaving(false);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{persona ? "Edit persona" : "New persona"}</DialogTitle>
          <DialogDescription>Saved on your account.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 rounded-md border p-3">
            <Label htmlFor="persona-idea">Describe the persona</Label>
            <p className="text-xs text-muted-foreground">
              Your idea is sent to the AI model set in Settings &gt; AI. The AI fills the fields below; review them before saving.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <VoiceInput wrapperClassName="min-w-0 sm:flex-1" className="h-11 md:h-8"
                id="persona-idea"
                placeholder="e.g. A patient maths tutor who explains each step for teenagers"
                maxLength={PERSONA_LIMITS.ideaChars}
                value={idea}
                onChange={(event) => setIdea(event.target.value)}
              />
              <Button variant="outline" className="h-11 w-full shrink-0 md:h-8 sm:w-auto" onClick={writeWithAi} disabled={writing || !idea.trim()}>
                <Sparkles className="size-4" /> {writing ? "Writing…" : "Write with AI"}
              </Button>
            </div>
          </div>

          <FormSection title="Persona details">
          <div className="grid gap-4 sm:grid-cols-[1fr_96px]">
            <div className="space-y-2">
              <Label htmlFor="persona-name">Name</Label>
              <VoiceInput className="h-11 md:h-8"
                id="persona-name"
                placeholder="Maths tutor"
                maxLength={PERSONA_LIMITS.nameChars}
                value={draft.name}
                onChange={(event) => patch({ name: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="persona-avatar">Avatar (optional)</Label>
              <Input className="h-11 md:h-8" id="persona-avatar" value={draft.avatar} onChange={(event) => patch({ avatar: event.target.value })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="persona-description">Description (optional)</Label>
            <VoiceInput className="h-11 md:h-8"
              id="persona-description"
              placeholder="Explains algebra step by step"
              maxLength={PERSONA_LIMITS.descriptionChars}
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="persona-prompt">System prompt (optional)</Label>
            <VoiceTextarea
              id="persona-prompt"
              rows={6}
              placeholder="You are a patient maths tutor. Explain each step and check understanding."
              value={draft.systemPrompt}
              onChange={(event) => patch({ systemPrompt: event.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="persona-starters">Starter prompts (optional)</Label>
            <VoiceTextarea
              id="persona-starters"
              rows={3}
              placeholder={"Explain quadratic equations\nCheck my working"}
              value={starterText}
              onChange={(event) => setStarterText(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">One per line, up to {PERSONA_LIMITS.starterCount}.</p>
          </div>
          </FormSection>

          <details className="rounded-md border p-3">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Advanced settings</summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="persona-model">Model (optional)</Label>
                <Input className="h-11 md:h-8"
                  id="persona-model"
                  placeholder="Chat model from AI settings"
                  value={draft.model}
                  onChange={(event) => patch({ model: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="persona-temperature">Temperature</Label>
                <Input className="h-11 md:h-8"
                  id="persona-temperature"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={0}
                  max={2}
                  aria-describedby="persona-temperature-hint"
                  value={draft.temperature}
                  onChange={(event) => patch({ temperature: Number(event.target.value) })}
                />
                <p id="persona-temperature-hint" className="text-xs text-muted-foreground">0 is focused, 2 is most varied. Default 0.7.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="persona-top-p">Top P</Label>
                <Input className="h-11 md:h-8"
                  id="persona-top-p"
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  min={0.05}
                  max={1}
                  aria-describedby="persona-top-p-hint"
                  value={draft.topP}
                  onChange={(event) => patch({ topP: Number(event.target.value) })}
                />
                <p id="persona-top-p-hint" className="text-xs text-muted-foreground">Lower values narrow word choice. Default 1.</p>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="persona-max-tokens">Max tokens (optional)</Label>
                <Input className="h-11 md:h-8"
                  id="persona-max-tokens"
                  type="number"
                  min={0}
                  max={PERSONA_LIMITS.maxTokens}
                  value={draft.maxTokens}
                  onChange={(event) => patch({ maxTokens: Number(event.target.value) })}
                />
                <p className="text-xs text-muted-foreground">0 uses the provider default.</p>
              </div>
            </div>
          </details>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" className="h-11 md:h-9" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button className="h-11 md:h-9" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
