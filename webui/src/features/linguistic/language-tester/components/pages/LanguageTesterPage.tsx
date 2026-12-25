/** Multiple-choice test: form on the left, the quiz on the right. */
"use client";

import { ListChecks } from "lucide-react";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { AssessmentFormSchema, AssessmentResultSchema, type AssessmentFormValues } from "../../types";
import { assessmentGenerateAction } from "../../actions/assessment";
import { assessmentMarkdown } from "../../lib/export";
import { useTester } from "../../hooks/useTester";
import { TesterLayout } from "../TesterLayout";
import { ResultHeader, TesterEmpty } from "../TesterParts";
import { AssessmentQuiz } from "../quiz/AssessmentQuiz";

import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";

const DEFAULTS: AssessmentFormValues = {
  level: "B1",
  num_questions: 5,
  scenario: RANDOM_CHOICE,
  user_details: RANDOM_CHOICE,
  custom_instructions: "",
};

export function LanguageTesterPage() {
  const savedLevel = useLanguagePair().profile.level;
  const defaults = { ...DEFAULTS, level: savedLevel ?? DEFAULTS.level };
  const t = useTester({
    schema: AssessmentFormSchema,
    resultSchema: AssessmentResultSchema,
    storageKey: "linguistic.language-tester.assessment.v1",
    defaults,
    action: assessmentGenerateAction,
  });
  useFollowLevel("assessment", true, (level) => t.persisted.form.setValue("level", level));

  const examples = ["Ordering food at a café", "Asking for directions", "A job interview"].map((scenario) => ({
    label: scenario,
    onSelect: () => t.runWith({ scenario }),
  }));

  return (
    <TesterLayout
      title="Multiple-Choice Test"
      description="Check what you know at your level. Answer questions about a real situation, then see why each answer is right."
      form={t.persisted.form}
      status={t.persisted.status}
      onReset={t.reset}
      onClear={t.clear}
      onSubmit={() => void t.submit()}
      onStop={t.tool.cancel}
      isPending={t.tool.isPending}
      error={t.tool.error}
      pairChosen={t.pair.chosen}
      submitLabel="Start test"
      pendingLabel="Writing your questions…"
      privacyNote="Your language pair and these settings are sent to the AI model."
      personaName="user_details"
      withCount
      examples={examples}
      hasResult={Boolean(t.result)}
      result={
        t.result ? (
          <div className="space-y-4">
            <ResultHeader
              pair={t.result.pair}
              level={t.result.level}
              currentPair={t.pair}
              getText={() => assessmentMarkdown(t.result!)}
              filename="multiple-choice-test"
              onNew={() => void t.submit()}
              busy={t.tool.isPending}
            />
            <AssessmentQuiz key={t.key} result={t.result} onProgress={(progress) => t.update((current) => ({ ...current, progress }))} />
          </div>
        ) : (
          <TesterEmpty
            icon={ListChecks}
            title="Your test appears here"
            description="Answer every question, check your score, then retry only the ones you missed."
            disabled={t.tool.isPending || !t.pair.chosen}
            examples={examples}
          />
        )
      }
    />
  );
}
