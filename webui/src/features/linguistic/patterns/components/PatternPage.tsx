"use client";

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

  return (
    <ExplainerPageShell
      title="Pattern Drill"
      description="Take one sentence pattern and swap words until it comes easily."
      busy={tool.isPending}
      busyLabel="Preparing your pattern…"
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
              <CardContent className="space-y-3 pt-6">
                <div className="space-y-0.5">
                  <p className="text-2xl font-semibold" dir="auto" lang={lang}>{current.pattern}</p>
                  {current.pattern_reading && <p className="text-sm text-muted-foreground">{current.pattern_reading}</p>}
                  <p className="text-base" dir="auto">{current.meaning}</p>
                  <p className="text-sm text-muted-foreground" dir="auto">{current.explanation}</p>
                </div>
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
            <DrillRound key={`${round}:${current.pattern}`} result={current} />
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
