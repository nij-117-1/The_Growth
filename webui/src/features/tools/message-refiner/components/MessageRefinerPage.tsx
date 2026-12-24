"use client";
// Message Refiner page: the draft form (tone, audience, goal) and the last refined message below it.
// Ported from the React Native form and result screens, merged into one page.

import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { MessageSquareText, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import {
  clearMessageRefinementAction,
  loadMessageRefinementAction,
  refineMessageAction,
  saveMessageRefinementAction,
} from "../actions";
import { toneOptions } from "../options";

const TONE_ARROW_STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
import {
  MESSAGE_REFINER_DEFAULTS,
  MESSAGE_REFINER_FORM_KEY,
  restoreForm,
  type SavedMessageRefinement,
} from "../lib/persistence";
import { AUDIENCE_MAX, GOAL_MAX, MESSAGE_MAX } from "../lib/validate";
import type { MessageRefinerFormValues } from "../types";
import { MessageRefinerResultView } from "./MessageRefinerResultView";

const SAVE_DELAY_MS = 600;

export function MessageRefinerPage() {
  const [form, setForm] = useState<MessageRefinerFormValues>(MESSAGE_REFINER_DEFAULTS);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [saved, setSaved] = useState<SavedMessageRefinement | null>(null);
  const [resultLoaded, setResultLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingSave = useRef<SavedMessageRefinement | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The form draft is a browser-only cache. The saved result lives on the server.
  useEffect(() => {
    // Hydration pattern: reading a client store into state after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const raw = window.localStorage.getItem(MESSAGE_REFINER_FORM_KEY);
      setForm(restoreForm(raw ? JSON.parse(raw) : null));
    } catch {
      setForm(MESSAGE_REFINER_DEFAULTS);
    }
    setDraftLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(MESSAGE_REFINER_FORM_KEY, JSON.stringify(form));
    } catch {
      // Storage may be full or disabled. The draft is only a convenience.
    }
  }, [draftLoaded, form]);

  useEffect(() => {
    let active = true;
    loadMessageRefinementAction().then((result) => {
      if (!active) return;
      if (result.ok) setSaved(result.data);
      else toast.error(result.error);
      setResultLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  function flushSave() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const next = pendingSave.current;
    pendingSave.current = null;
    if (!next) return;
    void saveMessageRefinementAction(next).then((result) => {
      if (!result.ok) toast.error(result.error);
    });
  }

  /** Updates the on-screen result at once and saves it after a short pause, like the RN app's per-edit save. */
  function changeSaved(next: SavedMessageRefinement) {
    setSaved(next);
    pendingSave.current = next;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flushSave, SAVE_DELAY_MS);
  }

  // Save any pending hand edit when the page is left.
  useEffect(() => () => flushSave(), []);

  function update<K extends keyof MessageRefinerFormValues>(key: K, value: MessageRefinerFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onRefine() {
    setPending(true);
    setError(null);
    const result = await refineMessageAction(form);
    setPending(false);
    if (result.ok) {
      setSaved(result.data);
      toast.success("Message refined.");
      // On desktop the result sits beside the form, so only phones scroll down to it.
      requestAnimationFrame(() => {
        if (window.matchMedia("(min-width: 1024px)").matches) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        resultRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
    } else {
      setError(result.error);
    }
  }

  /** Clears the saved result. A pending hand edit is dropped first so it cannot write the old text back. */
  async function clearResult() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    pendingSave.current = null;
    const result = await clearMessageRefinementAction();
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSaved(null);
    toast.success("Saved result cleared.");
  }

  /** Arrow keys move through the tone group and select the tone (radio group). Only the selected tone is a Tab stop. */
  function onToneKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = TONE_ARROW_STEP[event.key];
    if (!step || pending) return;
    event.preventDefault();
    const current = toneOptions.findIndex((option) => option.value === form.tone);
    const nextIndex = (current + step + toneOptions.length) % toneOptions.length;
    update("tone", toneOptions[nextIndex].value);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")[nextIndex]?.focus();
  }

  const resultRef = useRef<HTMLDivElement>(null);
  const disabled = pending;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 sm:gap-6 lg:max-w-6xl">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Message Refiner</h1>
        <p className="text-sm text-muted-foreground">
          Paste a draft, pick a tone, and say who it is for and what it should achieve.
        </p>
      </header>
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2 lg:items-start">
      <Card>
        <CardHeader className="sr-only">
          <CardTitle>Your message</CardTitle>
          <CardDescription>Message form</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 pt-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="mr-message">Your message</Label>
              <span className="text-xs text-muted-foreground">
                {form.message.length} / {MESSAGE_MAX}
              </span>
            </div>
            <VoiceTextarea
              id="mr-message"
              className="min-h-40"
              placeholder="e.g. Hi, can we move our call to later? I'm stuck in another meeting."
              value={form.message}
              onChange={(event) => update("message", event.target.value)}
              disabled={disabled}
              maxLength={MESSAGE_MAX}
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Tone</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tone" onKeyDown={onToneKeyDown}>
              {toneOptions.map((option) => {
                const selected = option.value === form.tone;
                return (
                  <Button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    className="h-11 sm:h-8"
                    variant={selected ? "default" : "outline"}
                    disabled={disabled}
                    onClick={() => update("tone", option.value)}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <OptionalFields label="More options (audience, goal)" defaultOpen={Boolean(form.audience || form.goal)}>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="mr-audience">Who is it for? (optional)</Label>
              <VoiceInput
                className="h-11 md:h-8"
                id="mr-audience"
                placeholder="e.g. my manager, a new client, a friend"
                value={form.audience}
                onChange={(event) => update("audience", event.target.value)}
                disabled={disabled}
                maxLength={AUDIENCE_MAX}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="mr-goal">What should it achieve? (optional)</Label>
              <VoiceInput
                className="h-11 md:h-8"
                id="mr-goal"
                placeholder="e.g. get a reply by Friday, confirm the meeting"
                value={form.goal}
                onChange={(event) => update("goal", event.target.value)}
                disabled={disabled}
                maxLength={GOAL_MAX}
              />
            </div>
          </div>

          </OptionalFields>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-2">
            <Button type="button" onClick={onRefine} disabled={disabled} className="h-11 w-full sm:h-8 sm:w-auto">
              <Sparkles />
              {pending ? "Refining…" : "Refine message"}
            </Button>
            <p className="text-xs text-muted-foreground">
              AI-generated output. Refining sends your message, tone, audience, and goal to an AI model. The draft stays in this browser, and the result is saved to your account until you clear it.
            </p>
            {pending ? (
              <p role="status" className="text-sm text-muted-foreground">
                Sending your draft to the AI model. This usually takes a few seconds.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 sm:gap-6">
        {!resultLoaded ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading your last refined message…
          </p>
        ) : null}

        {resultLoaded && saved ? (
          <div ref={resultRef} className="scroll-mt-24">
            <MessageRefinerResultView saved={saved} onChange={changeSaved} onClear={clearResult} />
          </div>
        ) : null}

        {resultLoaded && !saved ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            <MessageSquareText className="size-5" aria-hidden="true" />
            <p>Your refined message will appear here, with a subject line for emails and a list of what changed.</p>
            <p>
              Try a draft like &quot;Can we move our call to later?&quot; with the Professional tone.
            </p>
          </div>
        ) : null}
      </div>
      </div>
    </div>
  );
}
