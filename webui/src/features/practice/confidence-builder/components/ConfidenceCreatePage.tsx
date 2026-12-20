"use client";
// New task set page: what to build confidence in. The form draft is a browser cache; a set is saved only when
// the tasks come back, and then the page opens that set. Ported from the RN ConfidenceForm and useConfidenceCreate.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { createConfidenceSetAction } from "../actions";
import { comfortOptions, CONFIDENCE_DEFAULTS, focusChoices, focusLabelOf, RANDOM_FOCUS } from "../options";
import { toConfidenceForm } from "../lib/normalise";
import { FOCUS_MAX, INSTRUCTIONS_MAX, isComfort, isFocus, SITUATION_MAX } from "../lib/validate";
import type { ComfortLevel, ConfidenceFormValues } from "../types";
import { ChoiceSelect } from "./ChoiceSelect";

export const CONFIDENCE_DRAFT_KEY = "practice.confidence-builder.draft.v1";

export function ConfidenceCreatePage() {
  const router = useRouter();
  const [form, setForm] = useState<ConfidenceFormValues>(CONFIDENCE_DEFAULTS);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let base: ConfidenceFormValues;
    try {
      const raw = window.localStorage.getItem(CONFIDENCE_DRAFT_KEY);
      base = toConfidenceForm(raw ? JSON.parse(raw) : null, CONFIDENCE_DEFAULTS);
    } catch {
      base = CONFIDENCE_DEFAULTS;
    }
    // The "increase comfort" link on a task set passes the area and level, and those win over the draft.
    const params = new URLSearchParams(window.location.search);
    const focusParam = params.get("focus");
    const comfortParam = params.get("comfort");
    // Hydration pattern: reading a client store into state after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm({
      ...base,
      ...(isFocus(focusParam) ? { focus: focusParam.trim() } : {}),
      ...(isComfort(comfortParam) ? { comfort: comfortParam } : {}),
    });
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(CONFIDENCE_DRAFT_KEY, JSON.stringify(form));
    } catch {
      // Storage may be full or disabled. The draft is only a convenience.
    }
  }, [draftLoaded, form]);

  function update<K extends keyof ConfidenceFormValues>(key: K, value: ConfidenceFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  }

  async function generate() {
    if (form.focus.trim() === "") {
      setError("Choose a focus area, or type your own.");
      return;
    }
    setPending(true);
    setError(null);
    const result = await createConfidenceSetAction(form);
    if (!result.ok) {
      setPending(false);
      setError(result.error);
      return;
    }
    try {
      window.localStorage.removeItem(CONFIDENCE_DRAFT_KEY);
    } catch {
      // Nothing to do: the draft is only a convenience.
    }
    router.push(`/practice/confidence-builder/${result.data.id}`);
  }

  const focusMissing = error !== null && form.focus.trim() === "";
  const comfortLabel = comfortOptions.find((option) => option.value === form.comfort)?.label ?? form.comfort;
  const areaText = form.focus === RANDOM_FOCUS ? "one area we pick for you" : focusLabelOf(form.focus).trim() || "your area";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">New task set</h1>
      <Card>
        <CardHeader>
          <CardTitle>Set up your tasks</CardTitle>
          <CardDescription>Choose where you want to grow, and we will suggest small tasks to try.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <section className="grid gap-5 sm:grid-cols-2" aria-label="Your focus">
            <div className="flex flex-col gap-1.5">
              <ChoiceSelect
                id="cb-focus"
                label="Where do you want to feel more confident?"
                value={form.focus}
                onChange={(value) => update("focus", value)}
                options={focusChoices}
                allowCustom
                customPlaceholder="e.g. presenting to the board"
                maxLength={FOCUS_MAX}
                disabled={pending}
                invalid={focusMissing}
                describedBy={focusMissing ? "cb-error" : undefined}
              />
              {focusMissing ? (
                <p id="cb-error" role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
            <ChoiceSelect
              id="cb-comfort"
              label="How comfortable do you feel with this now?"
              value={form.comfort}
              onChange={(value) => update("comfort", value as ComfortLevel)}
              options={comfortOptions}
              disabled={pending}
            />
          </section>

          <div className="rounded-lg border bg-muted/40 p-3 text-sm">
            We will suggest 3 to 5 small tasks for {areaText}, starting at a {comfortLabel.toLowerCase()} comfort level.
          </div>

          <section className="flex flex-col gap-5" aria-label="Details (optional)">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cb-situation">Coming up (optional)</Label>
              <VoiceInput
                id="cb-situation"
                aria-describedby="cb-situation-count"
                placeholder="e.g. Team meeting on Thursday"
                value={form.situation}
                onChange={(event) => update("situation", event.target.value)}
                disabled={pending}
                maxLength={SITUATION_MAX}
              />
              <p id="cb-situation-count" className="self-end text-xs text-muted-foreground">
                {form.situation.length}/{SITUATION_MAX} characters
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cb-instructions">Instructions (optional)</Label>
              <VoiceTextarea
                id="cb-instructions"
                aria-describedby="cb-instructions-count"
                placeholder="e.g. Keep tasks at home or online"
                value={form.instructions}
                onChange={(event) => update("instructions", event.target.value)}
                disabled={pending}
                maxLength={INSTRUCTIONS_MAX}
              />
              <p id="cb-instructions-count" className="self-end text-xs text-muted-foreground">
                {form.instructions.length}/{INSTRUCTIONS_MAX} characters
              </p>
            </div>
          </section>

          {error && !focusMissing ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t pt-4">
            {pending ? (
              <p role="status" aria-live="polite" className="rounded-lg border bg-muted/40 p-3 text-sm">
                Writing your tasks. This can take a little while, so stay on this page.
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              The text you enter is sent to an AI model to make these tasks. Check them before you act on them.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
              <Link href="/practice/confidence-builder" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-9")}>
                <ArrowLeft />
                Back
              </Link>
              <Button
                type="button"
                className="h-11 sm:h-9 sm:ml-auto"
                onClick={() => void generate()}
                disabled={pending}
              >
                <Sparkles />
                {pending ? "Creating tasks…" : "Create tasks"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
