"use client";
// New task set page: what to build confidence in. The form draft is a browser cache; a set is saved only when
// the tasks come back, and then the page opens that set. Ported from the RN ConfidenceForm and useConfidenceCreate.

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { createConfidenceSetAction } from "../actions";
import { comfortOptions, CONFIDENCE_DEFAULTS, focusChoices } from "../options";
import { toConfidenceForm } from "../lib/normalise";
import { FOCUS_MAX, INSTRUCTIONS_MAX, isComfort, isFocus, SITUATION_MAX } from "../lib/validate";
import type { ComfortLevel, ConfidenceFormValues } from "../types";
import { ChoiceSelect } from "./ChoiceSelect";

export const CONFIDENCE_DRAFT_KEY = "practice.confidence-builder.draft.v1";

// The submit button stays pinned on small screens, so bring an error into view above it.
function revealError(node: HTMLElement | null) {
  if (node && window.matchMedia("(max-width: 1023px)").matches) node.scrollIntoView({ block: "center" });
}

export function ConfidenceCreatePage() {
  const router = useRouter();
  const [form, setForm] = useState<ConfidenceFormValues>(CONFIDENCE_DEFAULTS);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState<boolean | null>(null);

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

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (form.focus.trim() === "") {
      setError("Pick an area above, or type your own.");
      return;
    }
    setPending(true);
    setError(null);
    const result = await createConfidenceSetAction(form).catch(() => null);
    if (!result?.ok) {
      setPending(false);
      setError(result?.error ?? "Could not reach the server. Your answers are kept. Try again.");
      return;
    }
    try {
      window.localStorage.removeItem(CONFIDENCE_DRAFT_KEY);
    } catch {
      // Nothing to do: the draft is only a convenience.
    }
    router.push(`/communicate/confidence-builder/${result.data.id}`);
  }

  const focusMissing = error !== null && form.focus.trim() === "";
  const hasDetails = form.situation.trim() !== "" || form.instructions.trim() !== "";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <Link
        href="/communicate/confidence-builder"
        className="flex min-h-11 w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-6"
      >
        <ArrowLeft className="size-4" />
        Confidence Builder
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">New task set</h1>
        <p className="text-sm text-muted-foreground">
          Answer two questions and get 3 to 5 small, real-world tasks to try.
        </p>
      </div>
      {/* overflow-visible lets the submit button stick on small screens. */}
      <Card className="max-lg:overflow-visible">
        <CardContent>
          <form className="flex flex-col gap-6 max-lg:[&_input]:scroll-mb-24 max-lg:[&_textarea]:scroll-mb-24" onSubmit={(event) => void generate(event)} noValidate>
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
                <p ref={revealError} id="cb-error" role="alert" className="text-sm text-destructive">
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

            {/* Open on first paint when the restored draft already has details. */}
            <details className="rounded-lg border px-3" open={detailsOpen ?? hasDetails} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}>
              <summary className="flex min-h-11 cursor-pointer items-center rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                Add details (optional)
              </summary>
              <div className="flex flex-col gap-4 pb-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cb-situation">Something coming up</Label>
                  <VoiceInput
                    id="cb-situation"
                    placeholder="e.g. Team meeting on Thursday"
                    value={form.situation}
                    onChange={(event) => update("situation", event.target.value)}
                    disabled={pending}
                    maxLength={SITUATION_MAX}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cb-instructions">Limits or preferences</Label>
                  <VoiceTextarea
                    id="cb-instructions"
                    placeholder="e.g. Keep tasks at home or online"
                    value={form.instructions}
                    onChange={(event) => update("instructions", event.target.value)}
                    disabled={pending}
                    maxLength={INSTRUCTIONS_MAX}
                  />
                </div>
              </div>
            </details>

            {error && !focusMissing ? (
              <p ref={revealError} role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <div className="flex flex-col gap-2 max-lg:contents">
              <div className="flex flex-col gap-2 max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:-mx-4 max-lg:border-t max-lg:bg-card max-lg:px-4 max-lg:pt-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <Button type="submit" className="h-11 w-full sm:h-10" disabled={pending}>
                  <Sparkles />
                  {pending ? "Creating tasks…" : "Create tasks"}
                </Button>
                {pending ? (
                  <p role="status" className="text-sm">
                    Writing your tasks. This can take a little while, so stay on this page.
                  </p>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground max-lg:-mt-4">
                What you enter here (the area, your comfort level, and any details) is sent to an AI model to write the tasks. Check them before you act on them.
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
