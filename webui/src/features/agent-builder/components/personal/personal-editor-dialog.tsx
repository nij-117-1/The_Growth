"use client";

// src/features/agent-builder/components/personal/personal-editor-dialog.tsx
/** Create or edit a personal agent. The "Write with AI" box fills the descriptive fields from a short idea. */
import { StartFormField } from "../editor/start-form-field";
import { useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormSection } from "@/components/ui/form-layout";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { generatePersonalDraft } from "../../actions/personal-actions";
import { PromptAssist } from "../prompt-assist";
import { Switch } from "@/components/ui/switch";
import { EMPTY_PERSONAL_DRAFT, PERSONAL_LIMITS, draftFromPersonal, parseStarterText, personalFieldErrors, type PersonalAgent, type PersonalDraft } from "../../lib/personal-model";

interface Props {
  persona: PersonalAgent | null;
  /** New agents start as a persona for chat rooms (talk only, can join rooms). Ignored when editing. */
  startAsPersona?: boolean;
  onCancel: () => void;
  /** Resolves to an error message when the save failed. */
  onSave: (draft: PersonalDraft) => Promise<string | null>;
}

/** DOM id of each validated field. */
const FIELD_IDS = {
  name: "persona-name",
  description: "persona-description",
  systemPrompt: "persona-prompt",
  temperature: "persona-temperature",
  topP: "persona-top-p",
  maxTokens: "persona-max-tokens",
} as const;
type FieldName = keyof typeof FIELD_IDS;
const ADVANCED: readonly string[] = ["temperature", "topP", "maxTokens"];

function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{children}</p>;
}

/** Number inputs keep NaN while empty, so clearing one does not silently become 0. */
const numberValue = (value: number) => (Number.isNaN(value) ? "" : value);

export function PersonalEditorDialog({ persona, startAsPersona = false, onCancel, onSave }: Props) {
  const [draft, setDraft] = useState<PersonalDraft>(() => {
    if (persona) return draftFromPersonal(persona);
    return startAsPersona ? { ...EMPTY_PERSONAL_DRAFT, persona: true, chatRoomEligible: true } : EMPTY_PERSONAL_DRAFT;
  });
  const [starterText, setStarterText] = useState((persona?.starters ?? []).join("\n"));
  const [idea, setIdea] = useState("");
  const [writing, setWriting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [beforeAi, setBeforeAi] = useState<{ draft: PersonalDraft; starterText: string } | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [initial] = useState(() => JSON.stringify([draft, starterText]));
  const dirty = JSON.stringify([draft, starterText]) !== initial;
  const fieldErrors = attempted ? personalFieldErrors(draft) : {};

  const patch = (changes: Partial<PersonalDraft>) => setDraft((prev) => ({ ...prev, ...changes }));

  const invalid = (field: FieldName, hintId?: string) => ({
    "aria-invalid": fieldErrors[field] ? true : undefined,
    "aria-describedby": [hintId, fieldErrors[field] ? `${FIELD_IDS[field]}-error` : null].filter(Boolean).join(" ") || undefined,
  });

  const writeWithAi = async () => {
    if (writing || !idea.trim()) return;
    setWriting(true);
    setError(null);
    const result = await generatePersonalDraft(idea).catch(() => ({ ok: false as const, error: "Could not reach the server. Try again." }));
    setWriting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setBeforeAi({ draft, starterText });
    // Only the descriptive fields are filled. Model settings stay as the user set them.
    patch({
      name: result.data.name,
      description: result.data.description,
      avatar: result.data.avatar,
      systemPrompt: result.data.systemPrompt,
      starters: result.data.starters,
    });
    setStarterText(result.data.starters.join("\n"));
    toast.success("Agent written. Review it before saving.");
  };

  const undoAi = () => {
    if (!beforeAi) return;
    setDraft(beforeAi.draft);
    setStarterText(beforeAi.starterText);
    setBeforeAi(null);
  };

  const submit = async () => {
    const next: PersonalDraft = { ...draft, starters: parseStarterText(starterText) };
    const problems = Object.keys(personalFieldErrors(next)) as FieldName[];
    setAttempted(true);
    setError(null);
    if (problems.length > 0) {
      if (ADVANCED.includes(problems[0])) setAdvancedOpen(true);
      // Wait a frame so a closed "Advanced settings" is open before focusing inside it.
      requestAnimationFrame(() => document.getElementById(FIELD_IDS[problems[0]])?.focus());
      return;
    }
    setSaving(true);
    const failure = await onSave(next);
    setSaving(false);
    if (failure) setError(failure);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto max-lg:scroll-pb-24 sm:max-w-2xl"
        // Do not throw away typed changes on a stray tap or Esc. Cancel and Close still work.
        onInteractOutside={(event) => dirty && event.preventDefault()}
        onEscapeKeyDown={(event) => dirty && event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{persona ? (persona.persona ? "Edit persona" : "Edit agent") : startAsPersona ? "New persona" : "New agent"}</DialogTitle>
          <DialogDescription>Only you can see it. Only the name is required. It has no tools apart from the canvas.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 rounded-md border p-3">
            <Label htmlFor="persona-idea">Describe the agent</Label>
            <p className="text-xs text-muted-foreground">
              Your idea is sent to the AI model set in Settings &gt; AI. The AI fills the fields below; review them before saving.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <VoiceInput wrapperClassName="min-w-0 sm:flex-1" className="h-11 md:h-11 lg:h-8"
                id="persona-idea"
                placeholder="e.g. A patient maths tutor who explains each step for teenagers"
                maxLength={PERSONAL_LIMITS.ideaChars}
                value={idea}
                onChange={(event) => setIdea(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) void writeWithAi();
                }}
              />
              <Button variant="outline" className="h-11 w-full shrink-0 sm:h-11 sm:w-auto lg:h-8" onClick={writeWithAi} disabled={writing || !idea.trim()}>
                <Sparkles className="size-4" /> {writing ? "Writing…" : "Write with AI"}
              </Button>
            </div>
            {writing && <p role="status" className="text-xs text-muted-foreground">Writing the agent…</p>}
            {beforeAi && (
              <Button type="button" variant="link" className="h-11 px-0 sm:h-11 lg:h-8" onClick={undoAi}>
                Undo AI fill
              </Button>
            )}
          </div>

          <FormSection title="Agent details">
          <div className="grid gap-4 sm:grid-cols-[1fr_96px]">
            <div className="space-y-2">
              <Label htmlFor="persona-name">Name</Label>
              <VoiceInput className="h-11 md:h-11 lg:h-8"
                id="persona-name"
                required
                {...invalid("name")}
                placeholder="Maths tutor"
                maxLength={PERSONAL_LIMITS.nameChars}
                value={draft.name}
                onChange={(event) => patch({ name: event.target.value })}
              />
              <FieldError id="persona-name">{fieldErrors.name}</FieldError>
            </div>
            <div className="space-y-2">
              <Label htmlFor="persona-avatar">Avatar (optional)</Label>
              <Input className="h-11 md:h-11 lg:h-8" id="persona-avatar" value={draft.avatar} onChange={(event) => patch({ avatar: event.target.value })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="persona-description">Description (optional)</Label>
            <VoiceInput className="h-11 md:h-11 lg:h-8"
              id="persona-description"
              {...invalid("description")}
              placeholder="Explains algebra step by step"
              maxLength={PERSONAL_LIMITS.descriptionChars}
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
            />
            <FieldError id="persona-description">{fieldErrors.description}</FieldError>
          </div>

          <div className="space-y-2">
            <Label htmlFor="persona-prompt">Instructions for the AI (system prompt, optional)</Label>
            <VoiceTextarea
              id="persona-prompt"
              {...invalid("systemPrompt")}
              rows={6}
              placeholder="You are a patient maths tutor. Explain each step and check understanding."
              value={draft.systemPrompt}
              onChange={(event) => patch({ systemPrompt: event.target.value })}
            />
            <FieldError id="persona-prompt">{fieldErrors.systemPrompt}</FieldError>
            <PromptAssist
              kind="persona"
              idPrefix="persona"
              value={draft.systemPrompt}
              onChange={(systemPrompt) => patch({ systemPrompt })}
              name={draft.name}
              description={draft.description}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="persona-starters">Starter prompts (optional)</Label>
            <VoiceTextarea
              id="persona-starters"
              aria-describedby="persona-starters-hint"
              rows={3}
              placeholder={"Explain quadratic equations\nCheck my working"}
              value={starterText}
              onChange={(event) => setStarterText(event.target.value)}
            />
            <p id="persona-starters-hint" className="text-xs text-muted-foreground">
              One per line, up to {PERSONAL_LIMITS.starterCount}.
              {starterText.split("\n").filter((line) => line.trim()).length > PERSONAL_LIMITS.starterCount && " Extra lines will not be saved."}
            </p>
          </div>

          <StartFormField value={draft.startForm ?? []} onChange={(startForm) => patch({ startForm })} />
          {fieldErrors.startForm && <p role="alert" className="text-xs text-destructive">{fieldErrors.startForm}</p>}
          </FormSection>

          <details className="rounded-md border px-3" open={advancedOpen} onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}>
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Advanced settings</summary>
            <div className="grid gap-4 pb-3 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="persona-model">Model (optional)</Label>
                <Input className="h-11 md:h-11 lg:h-8"
                  id="persona-model"
                  placeholder="Chat model from AI settings"
                  value={draft.model}
                  onChange={(event) => patch({ model: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="persona-temperature">Temperature</Label>
                <Input className="h-11 md:h-11 lg:h-8"
                  id="persona-temperature"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={0}
                  max={2}
                  {...invalid("temperature", "persona-temperature-hint")}
                  value={numberValue(draft.temperature)}
                  onChange={(event) => patch({ temperature: event.target.valueAsNumber })}
                />
                <p id="persona-temperature-hint" className="text-xs text-muted-foreground">0 is focused, 2 is most varied. Default 0.7.</p>
                <FieldError id="persona-temperature">{fieldErrors.temperature}</FieldError>
              </div>
              <div className="space-y-2">
                <Label htmlFor="persona-top-p">Top P</Label>
                <Input className="h-11 md:h-11 lg:h-8"
                  id="persona-top-p"
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  min={0.05}
                  max={1}
                  {...invalid("topP", "persona-top-p-hint")}
                  value={numberValue(draft.topP)}
                  onChange={(event) => patch({ topP: event.target.valueAsNumber })}
                />
                <p id="persona-top-p-hint" className="text-xs text-muted-foreground">Lower values narrow word choice. Default 1.</p>
                <FieldError id="persona-top-p">{fieldErrors.topP}</FieldError>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="persona-max-tokens">Max tokens (optional)</Label>
                <Input className="h-11 md:h-11 lg:h-8"
                  id="persona-max-tokens"
                  type="number"
                  min={0}
                  max={PERSONAL_LIMITS.maxTokens}
                  inputMode="numeric"
                  {...invalid("maxTokens", "persona-max-tokens-hint")}
                  value={numberValue(draft.maxTokens)}
                  onChange={(event) => patch({ maxTokens: event.target.valueAsNumber })}
                />
                <p id="persona-max-tokens-hint" className="text-xs text-muted-foreground">0 uses the provider default.</p>
                <FieldError id="persona-max-tokens">{fieldErrors.maxTokens}</FieldError>
              </div>
            </div>
          </details>

          <div className="flex min-h-11 items-center justify-between gap-4">
            <Label htmlFor="persona-autospeak">Read replies aloud</Label>
            <Switch id="persona-autospeak" checked={draft.autoSpeak} onCheckedChange={(checked) => patch({ autoSpeak: checked })} />
          </div>

          <div className="flex min-h-11 items-start justify-between gap-4">
            <div className="min-w-0">
              <Label htmlFor="persona-talk-only">Persona (talk only)</Label>
              <p className="text-xs text-muted-foreground">Only for talking. It is the same in chat and in rooms, and it has no tools.</p>
            </div>
            <Switch
              id="persona-talk-only"
              checked={draft.persona === true}
              onCheckedChange={(checked) => patch({ persona: checked, chatRoomEligible: checked || draft.chatRoomEligible === true })}
            />
          </div>

          <div className="flex min-h-11 items-start justify-between gap-4">
            <div className="min-w-0">
              <Label htmlFor="persona-room-eligible">Can join chat rooms</Label>
              <p className="text-xs text-muted-foreground">Lets you add this agent to a group chat room with other agents.</p>
            </div>
            <Switch
              id="persona-room-eligible"
              checked={draft.chatRoomEligible === true || draft.persona === true}
              disabled={draft.persona === true}
              onCheckedChange={(checked) => patch({ chatRoomEligible: checked })}
            />
          </div>

          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={draft.canvas ?? false}
              onChange={(event) => patch({ canvas: event.target.checked })}
              aria-describedby="persona-canvas-hint"
              className="mt-1 size-5 shrink-0 accent-primary sm:size-4"
            />
            <span className="min-w-0">
              <span className="block font-medium">Canvas</span>
              <span id="persona-canvas-hint" className="block text-xs text-muted-foreground">
                Start new chats with a canvas: a document beside the chat that the agent and the user both edit. Each chat can turn it off. The model must support tool calling.
              </span>
            </span>
          </label>

          {error && <p ref={(node) => node?.scrollIntoView({ block: "nearest" })} role="alert" className="text-sm text-destructive max-lg:scroll-mb-24">{error}</p>}
        </div>

        {/* Phones and tablets: Save stays in reach while the long form scrolls. */}
        <DialogFooter className="max-lg:sticky max-lg:-bottom-4 max-lg:z-10 max-lg:bg-muted max-sm:flex-row max-sm:[&>*]:flex-1">
          <Button variant="outline" className="h-11 sm:h-11 lg:h-9" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button className="h-11 sm:h-11 lg:h-9" onClick={submit} disabled={saving || writing}>
            {saving ? "Saving…" : "Save agent"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
