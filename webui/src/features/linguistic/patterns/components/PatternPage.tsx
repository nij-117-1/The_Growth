"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one-tap starter topics run a drill at once (the blank box is no longer the first hurdle); the drill comes before the examples on the result, so the main action is near the top on phones; a finished drill offers the next pattern; the loading text names the language.

import { useMemo, useState } from "react";
import { Blocks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField } from "@/features/learning/explainer/components/fields";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { getPatternAction } from "../actions/pattern";
import { PatternFormSchema, PatternResultSchema, TOPIC_MAX, type PatternForm, type PatternResult } from "../lib/schema";
import { PATTERN_STARTERS } from "../lib/starters";
import { DrillRound } from "./DrillRound";

const DEFAULTS: PatternForm = { topic: "" };

async function run({ values, fresh }: { values: PatternForm; fresh: boolean }): Promise<PatternResult> {
  const response = await getPatternAction(values, fresh);
  if (!response.ok) throw new Error(response.error);
  return response.data;
}

export function PatternPage() {
  const persisted = usePersistedForm<PatternForm, PatternResult>({
    schema: PatternFormSchema,
    storageKey: "linguistic.patterns.v1",
    defaults: DEFAULTS,
  });
  // Restarts the drill when a new pattern arrives.
  const [round, setRound] = useState(0);
  const tool = useToolRequest<{ values: PatternForm; fresh: boolean }, PatternResult>({
    run,
    onSuccess: (next) => {
      persisted.setResult(next);
      setRound((value) => value + 1);
    },
  });
  const pair = useToolLanguagePair();
  const result = useMemo(() => {
    const parsed = PatternResultSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);
  const current = result && result.target_language === pair.targetLanguage ? result : null;
  const lang = speechLang(current?.target_language);

  const generate = (fresh: boolean) => persisted.form.handleSubmit((values) => tool.execute({ values, fresh }));

  // A starter fills the box, so the user sees what was asked, and runs straight away.
  function startWith(topic: string) {
    persisted.form.setValue("topic", topic, { shouldDirty: true });
    tool.execute({ values: { topic }, fresh: false });
  }

  return (
    <ExplainerPageShell
      title="Pattern Drill"
      description="Take one sentence pattern and swap words until it comes easily."
      hideHeading
      busy={tool.isPending}
      busyLabel={`Preparing a pattern in ${pair.targetLanguage}…`}
      onStop={tool.cancel}
      hasResult={Boolean(current)}
      backLabel="Another pattern"
      form={
        <form onSubmit={generate(false)} className="space-y-4" noValidate>
          <ToolLanguagePair />
          <InputField
            label="What do you want to say? (optional)"
            htmlFor="topic"
            placeholder="e.g. ask for something, say what I like"
            dir="auto"
            maxLength={TOPIC_MAX}
            disabled={tool.isPending}
            {...persisted.form.register("topic")}
          />
          {!current && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Or start with a common one</legend>
              <div className="flex flex-wrap gap-2">
                {PATTERN_STARTERS.map((starter) => (
                  <Button
                    key={starter.topic}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={tool.isPending || !pair.chosen}
                    onClick={() => startWith(starter.topic)}
                  >
                    {starter.label}
                  </Button>
                ))}
              </div>
            </fieldset>
          )}
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Show pattern"
            submitPendingLabel="Preparing…"
            note="Your request, language pair, level and goal are sent to an AI model. A pattern is saved, so the same request shows it again."
          />
          {current && (
            <Button type="button" variant="outline" className="h-11 w-full md:h-9" disabled={tool.isPending || !pair.chosen} onClick={() => void generate(true)()}>
              Give me a different pattern
            </Button>
          )}
        </form>
      }
      result={
        current ? (
          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-3 pt-0">
                <div className="space-y-0.5">
                  <p className="text-2xl font-semibold" dir="auto" lang={lang}>{current.pattern}</p>
                  {current.pattern_reading && <p className="text-sm text-muted-foreground">{current.pattern_reading}</p>}
                  <p className="text-base" dir="auto">{current.meaning}</p>
                  <p className="text-sm text-muted-foreground" dir="auto">{current.explanation}</p>
                </div>
              </CardContent>
            </Card>
            <DrillRound
              key={`${round}:${current.pattern}`}
              result={current}
              onNewPattern={() => void generate(true)()}
              newPatternBusy={tool.isPending}
              newPatternDisabled={!pair.chosen}
            />
            <Card>
              <CardContent className="space-y-3 pt-0">
                <h2 className="text-sm font-semibold">Examples</h2>
                <ul className="space-y-3">
                  {current.examples.map((example, index) => (
                    <li key={index} className="space-y-0.5">
                      <p className="text-lg" dir="auto" lang={lang}>{example.sentence}</p>
                      {example.reading && <p className="text-sm text-muted-foreground">{example.reading}</p>}
                      <p className="text-sm" dir="auto">{example.translation}</p>
                      <ListenButton text={example.sentence} language={current.target_language} label={`example ${index + 1}`} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">AI-generated. Check anything important with a teacher or dictionary.</p>
          </div>
        ) : (
          <EmptyResult
            icon={Blocks}
            title="Your pattern will appear here"
            description="For example “___ please”: see it used, then make your own sentences with water, coffee and tickets."
          />
        )
      }
    />
  );
}
