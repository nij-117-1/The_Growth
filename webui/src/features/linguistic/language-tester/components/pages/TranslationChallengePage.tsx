// Adopted design (design-lab, 2026-12-30). Differs on purpose: the result opens with a three-step strip (translate, check, improve) and one next-action line; the empty state explains the loop with an example line instead of only a prompt; "Next challenge" is the main action once an answer is right; the form, settings and AI disclosure are unchanged.
/** Translation challenge: form on the left, the challenge and the learner's attempt on the right. */
"use client";

import { Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SelectField } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ChallengeFormSchema, ChallengeResultSchema, directions, type ChallengeFormValues } from "../../types";
import { challengeGenerateAction } from "../../actions/challenge";
import { challengeMarkdown } from "../../lib/export";
import { directionLabel } from "../../lib/options";
import { useTester } from "../../hooks/useTester";
import { TesterLayout } from "../TesterLayout";
import { ResultHeader } from "../TesterParts";
import { TranslationChallengeResult } from "../results/TranslationChallengeResult";

import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";

const DEFAULTS: ChallengeFormValues = {
  level: "B1",
  scenario: RANDOM_CHOICE,
  user_persona: RANDOM_CHOICE,
  direction: "random",
  custom_instructions: "",
};

const LOOP = ["Translate a real-life line in your own words.", "Check it for corrections, a verdict and a tip.", "Improve it, or compare with the model answer."];

/** The empty state: the loop in three steps and an example line, so the first screen teaches the task. */
function ChallengeIntro({ disabled, examples }: { disabled: boolean; examples: { label: string; onSelect: () => void }[] }) {
  return (
    <Card className="border-dashed">
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Repeat className="mt-0.5 size-6 shrink-0 text-muted-foreground" aria-hidden />
          <div className="space-y-1">
            <p className="font-medium">Your challenge appears here</p>
            <p className="text-sm text-muted-foreground">One line from everyday life, at your level. Start with a situation or press New challenge.</p>
          </div>
        </div>
        <ol className="space-y-2 text-sm">
          {LOOP.map((text, index) => (
            <li key={text} className="flex items-start gap-2">
              <span aria-hidden className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-medium">
                {index + 1}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          <p className="text-xs font-medium text-muted-foreground">Example line (shown in English; your challenges use your language pair)</p>
          <p className="mt-1">&ldquo;Could you tell me where the train station is?&rdquo;</p>
          <p className="mt-2 text-xs text-muted-foreground">Your answer is checked only when you press Check.</p>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Or start with an example:</p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            {examples.map((example) => (
              <Button key={example.label} type="button" variant="outline" size="sm" className="h-11 sm:h-8" disabled={disabled} onClick={example.onSelect}>
                {example.label}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function TranslationChallengePage() {
  const savedLevel = useLanguagePair().profile.level;
  const defaults = { ...DEFAULTS, level: savedLevel ?? DEFAULTS.level };
  const t = useTester({
    schema: ChallengeFormSchema,
    resultSchema: ChallengeResultSchema,
    storageKey: "linguistic.language-tester.challenge.v1",
    defaults,
    action: challengeGenerateAction,
  });
  useFollowLevel("challenge", true, (level) => t.persisted.form.setValue("level", level));
  const pair = { native: t.pair.nativeLanguage, target: t.pair.targetLanguage };

  const examples = ["Asking for directions", "A doctor's appointment", "Negotiating a rent"].map((scenario) => ({
    label: scenario,
    onSelect: () => t.runWith({ scenario }),
  }));

  return (
    <TesterLayout
      title="Translation Challenge"
      description="Translate one real-life line in your own words, then get it corrected and compare it with a model answer."
      form={t.persisted.form}
      status={t.persisted.status}
      onReset={t.reset}
      onClear={t.clear}
      onSubmit={() => void t.submit()}
      onStop={t.tool.cancel}
      isPending={t.tool.isPending}
      error={t.tool.error}
      pairChosen={t.pair.chosen}
      submitLabel="New challenge"
      pendingLabel="Writing your challenge…"
      privacyNote="Your language pair and these settings are sent to the AI model. Your attempt is sent only when you press Check."
      personaName="user_persona"
      extra={
        <SelectField
          label="Direction"
          name="direction"
          htmlFor="direction"
          control={t.persisted.form.control}
          options={[
            { value: "random", label: "Random" },
            ...directions.map((value) => ({ value, label: directionLabel(value, pair) })),
          ]}
          disabled={t.tool.isPending}
        />
      }
      examples={examples}
      hasResult={Boolean(t.result)}
      result={
        t.result ? (
          <div className="space-y-4">
            <ResultHeader
              pair={t.result.pair}
              level={t.result.level}
              currentPair={t.pair}
              getText={() => challengeMarkdown(t.result!)}
              filename="translation-challenge"
              onNew={() => void t.submit()}
              busy={t.tool.isPending}
            />
            <TranslationChallengeResult
              key={t.key}
              result={t.result}
              onNext={() => void t.submit()}
              onProgress={(change) =>
                t.update((current) => ({
                  ...current,
                  progress: change(current.progress ?? { attempt: "", revealed: false }),
                }))
              }
            />
          </div>
        ) : (
          <ChallengeIntro disabled={t.tool.isPending || !t.pair.chosen} examples={examples} />
        )
      }
    />
  );
}
