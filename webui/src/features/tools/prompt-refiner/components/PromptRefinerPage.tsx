"use client";
// Prompt Refiner: paste a rough prompt, add an optional goal and constraints, and get a clearer version.
// Ported from the React Native PromptRefinerTool. The form is not saved between visits, as in the RN app.

import { useState } from "react";
import { Copy, HelpCircle, ListChecks, RefreshCcw, Sparkles, Volume2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { refinePromptAction } from "../actions";
import { copyText, speakText } from "../lib/speech";
import { GOAL_MAX, ORIGINAL_MAX, PROMPT_MAX } from "../lib/validate";
import type { PromptRefinerFormValues, PromptRefinerResult } from "../types";

const DEFAULTS: PromptRefinerFormValues = { originalPrompt: "", goal: "", constraints: "" };

export function PromptRefinerPage() {
  const [form, setForm] = useState<PromptRefinerFormValues>(DEFAULTS);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PromptRefinerResult | null>(null);

  function update<K extends keyof PromptRefinerFormValues>(key: K, value: PromptRefinerFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function reset() {
    setForm(DEFAULTS);
    setResult(null);
    setError(null);
  }

  async function onRefine() {
    setPending(true);
    setError(null);
    const response = await refinePromptAction(form);
    setPending(false);
    if (response.ok) {
      setResult(response.data);
    } else {
      setResult(null);
      setError(response.error);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Your prompt</CardTitle>
          <CardDescription>Paste a rough prompt. Add a goal or constraints if you have them.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="pr-prompt">Your prompt</Label>
              <span className="text-xs text-muted-foreground">
                {form.originalPrompt.length} / {ORIGINAL_MAX}
              </span>
            </div>
            <Textarea
              id="pr-prompt"
              className="min-h-40"
              placeholder="e.g. write something about our new app for social media"
              value={form.originalPrompt}
              onChange={(event) => update("originalPrompt", event.target.value)}
              disabled={pending}
              maxLength={ORIGINAL_MAX}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="pr-goal">Goal (optional)</Label>
            <Input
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
            <Input
              id="pr-constraints"
              placeholder="e.g. under 100 words, bullet points, friendly tone"
              value={form.constraints}
              onChange={(event) => update("constraints", event.target.value)}
              disabled={pending}
              maxLength={PROMPT_MAX}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={onRefine} disabled={pending || form.originalPrompt.trim() === ""}>
              <Sparkles />
              {pending ? "Refining…" : "Refine prompt"}
            </Button>
            <Button type="button" variant="outline" onClick={reset} disabled={pending}>
              <RefreshCcw />
              Reset
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {result ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wand2 className="size-4" />
                Refined prompt
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="whitespace-pre-wrap rounded-lg border bg-background p-4 text-sm leading-6 select-text">
                {result.refinedPrompt || "No refined prompt was returned."}
              </div>
              {result.refinedPrompt.trim() !== "" ? (
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => void copyText(result.refinedPrompt, "Prompt")}>
                    <Copy />
                    Copy prompt
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => speakText(result.refinedPrompt)}>
                    <Volume2 />
                    Listen
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {result.changes.length > 0 ? (
            <Card className="bg-emerald-50 dark:bg-emerald-950/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListChecks className="size-4" />
                  What changed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {result.changes.map((change, index) => (
                    <li key={index}>{change}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {result.clarifyingQuestions.length > 0 ? (
            <Card className="bg-sky-50 dark:bg-sky-950/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="size-4" />
                  Questions to sharpen it
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {result.clarifyingQuestions.map((question, index) => (
                    <li key={index}>{question}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
