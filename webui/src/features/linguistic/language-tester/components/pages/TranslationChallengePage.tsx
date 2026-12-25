/** Translation challenge: form on the left, the challenge and the learner's attempt on the right. */
"use client";

import { Repeat } from "lucide-react";
import { SelectField } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ChallengeFormSchema, ChallengeResultSchema, directions, type ChallengeFormValues } from "../../types";
import { challengeGenerateAction } from "../../actions/challenge";
import { challengeMarkdown } from "../../lib/export";
import { directionLabel } from "../../lib/options";
import { useTester } from "../../hooks/useTester";
import { TesterLayout } from "../TesterLayout";
import { ResultHeader, TesterEmpty } from "../TesterParts";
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
              onProgress={(change) =>
                t.update((current) => ({
                  ...current,
                  progress: change(current.progress ?? { attempt: "", revealed: false }),
                }))
              }
            />
          </div>
        ) : (
          <TesterEmpty
            icon={Repeat}
            title="Your challenge appears here"
            description="Write your translation, press Check for corrections, then improve it and check again."
            disabled={t.tool.isPending || !t.pair.chosen}
            examples={examples}
          />
        )
      }
    />
  );
}
