"use client";
// New task set page: what to build confidence in. The form draft is a browser cache; a set is saved only when
// the tasks come back, and then the page opens that set. Ported from the RN ConfidenceForm and useConfidenceCreate.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createConfidenceSetAction } from "../actions";
import { comfortOptions, CONFIDENCE_DEFAULTS, focusOptions } from "../options";
import { toConfidenceForm } from "../lib/normalise";
import { INSTRUCTIONS_MAX, SITUATION_MAX } from "../lib/validate";
import type { ComfortLevel, ConfidenceFocus, ConfidenceFormValues } from "../types";

export const CONFIDENCE_DRAFT_KEY = "practice.confidence-builder.draft.v1";

export function ConfidenceCreatePage() {
  const router = useRouter();
  const [form, setForm] = useState<ConfidenceFormValues>(CONFIDENCE_DEFAULTS);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONFIDENCE_DRAFT_KEY);
      // Hydration pattern: reading a client store into state after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(toConfidenceForm(raw ? JSON.parse(raw) : null, CONFIDENCE_DEFAULTS));
    } catch {
      setForm(CONFIDENCE_DEFAULTS);
    }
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
  }

  async function generate() {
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

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Confidence Builder</h1>
      <Card>
        <CardHeader>
          <CardTitle>New task set</CardTitle>
          <CardDescription>Tell us where you want to feel more confident. We will suggest small tasks to try.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label>Where do you want to feel more confident?</Label>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Focus area">
              {focusOptions.map((option) => (
                <ChoiceButton
                  key={option.value}
                  label={option.label}
                  selected={form.focus === option.value}
                  disabled={pending}
                  onSelect={() => update("focus", option.value as ConfidenceFocus)}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>How comfortable do you feel with this now?</Label>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Comfort level">
              {comfortOptions.map((option) => (
                <ChoiceButton
                  key={option.value}
                  label={option.label}
                  selected={form.comfort === option.value}
                  disabled={pending}
                  onSelect={() => update("comfort", option.value as ComfortLevel)}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="cb-situation">Coming up (optional)</Label>
            <Input
              id="cb-situation"
              placeholder="e.g. Team meeting on Thursday"
              value={form.situation}
              onChange={(event) => update("situation", event.target.value)}
              disabled={pending}
              maxLength={SITUATION_MAX}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="cb-instructions">Instructions (optional)</Label>
            <Textarea
              id="cb-instructions"
              placeholder="e.g. Keep tasks at home or online"
              value={form.instructions}
              onChange={(event) => update("instructions", event.target.value)}
              disabled={pending}
              maxLength={INSTRUCTIONS_MAX}
            />
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void generate()} disabled={pending}>
              <Sparkles />
              {pending ? "Creating tasks…" : "Create tasks"}
            </Button>
            <Link href="/practice/confidence-builder" className={buttonVariants({ variant: "outline" }) + " max-sm:size-11 max-sm:px-0"} aria-label="Back" title="Back">
              <ArrowLeft />
              <span className="max-sm:sr-only">Back</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ChoiceButton({
  label,
  selected,
  disabled,
  onSelect,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  return (
    <Button
      type="button"
      role="radio"
      aria-checked={selected}
      size="sm"
      variant={selected ? "default" : "outline"}
      disabled={disabled}
      onClick={onSelect}
    >
      {label}
    </Button>
  );
}
