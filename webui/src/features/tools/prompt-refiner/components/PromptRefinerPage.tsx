"use client";
// Prompt Refiner: paste a rough prompt, add an optional goal and constraints, and get a clearer version.
// Ported from the React Native PromptRefinerTool. The form and last result are kept in this browser until Reset.

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, HelpCircle, ListChecks, RefreshCcw, Sparkles, Volume2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { refinePromptAction } from "../actions";
import { speakText } from "../lib/speech";
import { ANSWER_MAX, GOAL_MAX, ORIGINAL_MAX, PROMPT_MAX } from "../lib/validate";
import { addAnswers, EMPTY_FORM, PROMPT_REFINER_DRAFT_KEY, restoreDraft } from "../lib/persistence";
import type { PromptRefinerFormValues, PromptRefinerResult } from "../types";

const EXAMPLE: PromptRefinerFormValues = {
  originalPrompt: "write something about our new app for social media",
  goal: "a post that gets people to try the app",
  constraints: "under 80 words, friendly, one call to action",
  details: "",
};

// Smooth scrolling only when the user has not asked for reduced motion.
function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

export function PromptRefinerPage({ owner }: { owner: string }) {
  // One draft per signed-in user, so a shared browser never shows another person's prompt.
  const draftKey = `${PROMPT_REFINER_DRAFT_KEY}:${owner}`;
  const [form, setForm] = useState<PromptRefinerFormValues>(EMPTY_FORM);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [missing, setMissing] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PromptRefinerResult | null>(null);

  function update<K extends keyof PromptRefinerFormValues>(key: K, value: PromptRefinerFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const [confirmReset, setConfirmReset] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    // Hydration pattern: reading a client store into state after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const draft = restoreDraft(window.localStorage.getItem(draftKey));
      setForm(draft.form);
      setResult(draft.result);
    } catch {
      // Storage may be disabled. The draft is only a convenience.
    }
    setDraftLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [draftKey]);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ form, result }));
    } catch {
      // Storage may be full or disabled.
    }
  }, [draftKey, draftLoaded, form, result]);

  // A failed Regenerate happens down in the result card, but the error renders in the form.
  // Bring it into view so the user sees why nothing changed.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
  }, [error]);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = setTimeout(() => setConfirmReset(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmReset]);

  // Reset throws away typed text and the result, so ask once when there is something to lose.
  function resetWithConfirm() {
    const hasWork = form.originalPrompt.trim() !== "" || result !== null;
    if (hasWork && !confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    reset();
  }

  function reset() {
    setForm(EMPTY_FORM);
    setResult(null);
    setError(null);
    setMissing(false);
    setAnswers([]);
  }

  // Below lg the result stacks under the form, so offer a jump each way.
  function jumpTo(anchor: HTMLElement | null, focusTarget: HTMLElement | null = anchor) {
    anchor?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    focusTarget?.focus({ preventScroll: true });
  }

  async function onRefine(values: PromptRefinerFormValues = form) {
    if (pending) return;
    if (values.originalPrompt.trim() === "") {
      setMissing(true);
      promptRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    const response = await refinePromptAction(values).catch(() => ({
      ok: false as const,
      error: "Could not reach the server. Your text is still here.",
    }));
    setPending(false);
    if (response.ok) {
      setForm(values);
      setResult(response.data);
      setAnswers([]);
      // The button that started the run is disabled while it runs, so focus would drop to the page. Move it to the result.
      requestAnimationFrame(() => {
        // On desktop the result sits beside the form, so only smaller screens scroll to it.
        if (!window.matchMedia("(min-width: 1024px)").matches) {
          resultRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
        }
        resultRef.current?.focus({ preventScroll: true });
      });
    } else {
      // Keep the previous result: a failed regenerate should not wipe a refined prompt the user may still need.
      setError(response.error);
    }
  }

  const hasAnswers = answers.some((answer) => answer?.trim());

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 sm:gap-6 lg:max-w-6xl">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Prompt Refiner</h1>
        <p className="text-sm text-muted-foreground">
          Turn a rough prompt into a clear one an AI model can follow, then copy it where you need it.
        </p>
      </header>
      {result ? (
        <Button type="button" variant="outline" className="h-11 w-full lg:hidden" onClick={() => jumpTo(resultRef.current)}>
          View refined prompt
          <ArrowDown />
        </Button>
      ) : null}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2 lg:items-start">
      <Card ref={formRef} className="scroll-mt-24">
        <CardHeader className="sr-only">
          <CardTitle>Your prompt</CardTitle>
          <CardDescription>Prompt form</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 pt-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pr-prompt">Your prompt</Label>
              <span id="pr-prompt-count" className="text-xs text-muted-foreground">
                {form.originalPrompt.length} / {ORIGINAL_MAX}
              </span>
            </div>
            <VoiceTextarea
              ref={promptRef}
              id="pr-prompt"
              aria-invalid={missing}
              aria-describedby={missing ? "pr-prompt-error pr-prompt-count" : "pr-prompt-count"}
              className="min-h-40"
              placeholder="e.g. write something about our new app for social media"
              value={form.originalPrompt}
              onChange={(event) => {
                // Earlier answers belonged to the earlier prompt once it is cleared.
                const value = event.target.value;
                setForm((prev) => ({ ...prev, originalPrompt: value, details: value.trim() ? prev.details : "" }));
                setMissing(false);
              }}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  void onRefine();
                }
              }}
              disabled={pending}
              maxLength={ORIGINAL_MAX}
            />
            {missing ? (
              <p id="pr-prompt-error" role="alert" className="text-sm text-destructive">
                Type or paste the prompt you want to improve.
              </p>
            ) : null}
          </div>
          <OptionalFields label="More options (goal, constraints)" defaultOpen={Boolean(form.goal || form.constraints)}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="pr-goal">Goal (optional)</Label>
            <VoiceInput
              className="h-11 md:h-11 lg:h-8"
              id="pr-goal"
              placeholder="What should the AI produce?"
              value={form.goal}
              onChange={(event) => update("goal", event.target.value)}
              disabled={pending}
              maxLength={GOAL_MAX}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="pr-constraints">Constraints (optional)</Label>
            <VoiceInput
              className="h-11 md:h-11 lg:h-8"
              id="pr-constraints"
              placeholder="e.g. under 100 words, bullet points, friendly tone"
              value={form.constraints}
              onChange={(event) => update("constraints", event.target.value)}
              disabled={pending}
              maxLength={PROMPT_MAX}
            />
          </div>
          </OptionalFields>
          {form.details ? (
            <details className="rounded-lg border border-border/70 px-3 text-sm">
              <summary className="min-h-11 cursor-pointer py-3 font-medium">Your answers are included</summary>
              <p className="whitespace-pre-wrap break-words text-muted-foreground">{form.details}</p>
              <Button type="button" variant="ghost" className="my-2 h-11 md:h-11 lg:h-8" onClick={() => update("details", "")} disabled={pending}>
                Remove answers
              </Button>
            </details>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 md:h-11 flex-1 sm:flex-none lg:h-8" onClick={() => void onRefine()} disabled={pending}>
              <Sparkles />
              {pending ? "Refining…" : "Refine prompt"}
            </Button>
            <Button
              type="button"
              variant={confirmReset ? "destructive" : "outline"}
              className="h-11 md:h-11 lg:h-8"
              onClick={resetWithConfirm}
              disabled={pending}
            >
              <RefreshCcw />
              {confirmReset ? "Tap again to clear" : "Reset"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            The refined prompt is written by AI. Your prompt, goal and constraints are sent to the AI model to rewrite them.
            Your text and the last result stay in this browser until you reset. Ctrl or ⌘ + Enter refines.
          </p>
          {pending ? (
            <p role="status" className="text-sm text-muted-foreground">
              Refining your prompt. This usually takes a few seconds, and your text stays here.
            </p>
          ) : null}
          {error ? (
            <p ref={errorRef} role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {result ? (
        <div ref={resultRef} tabIndex={-1} className="flex min-w-0 scroll-mt-24 flex-col gap-4 outline-none sm:gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <Wand2 className="size-4" />
                Refined prompt
                <span className="rounded-full border border-border px-2 py-0.5 text-xs font-normal text-muted-foreground">
                  AI-generated
                </span>
              </CardTitle>
              <CardDescription>Check that it keeps your intent before you use it.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {result.refinedPrompt.trim() !== "" ? (
                <>
                  {/* Plain text on purpose: it shows exactly what Copy gives. Markdown would hide <tags> and markers. */}
                  <p className="rounded-lg border bg-background p-4 text-sm leading-6 break-words whitespace-pre-wrap select-text">
                    {result.refinedPrompt}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <ResultActions
                      getText={() => result.refinedPrompt}
                      filename="refined-prompt"
                      onRegenerate={() => void onRefine()}
                      disabled={pending}
                    />
                    <Button type="button" variant="outline" className="h-11 md:h-11 lg:h-8" onClick={() => speakText(result.refinedPrompt)}>
                      <Volume2 />
                      Listen
                    </Button>
                  </div>
                </>
              ) : (
                // An empty answer is a dead end without this: give the user a way to ask again.
                <div className="flex flex-col items-start gap-2">
                  <p className="text-sm text-muted-foreground">No refined prompt was returned.</p>
                  <Button type="button" variant="outline" className="h-11 md:h-11 lg:h-8" onClick={() => void onRefine()} disabled={pending}>
                    <RefreshCcw />
                    Try again
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {result.clarifyingQuestions.length > 0 ? (
            <Card className="bg-muted/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="size-4" />
                  Questions to sharpen it
                </CardTitle>
                <CardDescription>Answer any you like, then refine again.</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  className="flex flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!hasAnswers) return;
                    void onRefine({ ...form, details: addAnswers(form.details ?? "", result.clarifyingQuestions, answers) });
                  }}
                >
                  {result.clarifyingQuestions.map((question, index) => (
                    <div key={question} className="flex flex-col gap-2">
                      <Label htmlFor={`pr-answer-${index}`} className="leading-5">
                        {question}
                      </Label>
                      <VoiceInput
                        className="h-11 bg-background md:h-11 lg:h-8"
                        id={`pr-answer-${index}`}
                        value={answers[index] ?? ""}
                        onChange={(event) => {
                          const next = [...answers];
                          next[index] = event.target.value;
                          setAnswers(next);
                        }}
                        disabled={pending}
                        maxLength={ANSWER_MAX}
                      />
                    </div>
                  ))}
                  <Button type="submit" className="h-11 md:h-11 self-start lg:h-8" disabled={pending || !hasAnswers}>
                    <Sparkles />
                    {pending ? "Refining…" : "Refine with my answers"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {result.changes.length > 0 ? (
            <Card className="bg-muted/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListChecks className="size-4" />
                  What changed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {result.changes.map((change, index) => (
                    <li key={index}>
                      <MarkdownContent content={change} enableMath={false} listen={false} layout="prose" size="compact" />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          <Button type="button" variant="outline" className="h-11 w-full lg:hidden" onClick={() => jumpTo(formRef.current, promptRef.current)} disabled={pending}>
            <ArrowUp />
            Edit your prompt
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          <Wand2 className="size-5" aria-hidden="true" />
          <p>Your clearer prompt appears here, with what changed and questions that would sharpen it.</p>
          <p>For example, &quot;{EXAMPLE.originalPrompt}&quot; gets an audience, a format, and a length.</p>
          <Button
            type="button"
            variant="outline"
            className="h-11 md:h-11 text-foreground lg:h-8"
            disabled={pending || form.originalPrompt.trim() !== ""}
            onClick={() => {
              setForm(EXAMPLE);
              setMissing(false);
              promptRef.current?.focus();
            }}
          >
            {form.originalPrompt.trim() !== "" ? "Press Reset to try the example" : "Use this example"}
          </Button>
        </div>
      )}
      </div>
    </div>
  );
}
