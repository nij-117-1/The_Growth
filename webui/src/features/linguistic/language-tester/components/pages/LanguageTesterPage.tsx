// Adopted design (design-lab, 2026-12-30). Differs on purpose: after a check the learner gets one next step (try the next level when they score 4 in 5 or better, otherwise review what they missed); a "Past scores" list shows recent tests in this browser; the empty state shows a labelled sample question so the format is clear before the first run.
/** Multiple-choice test: form on the left, the quiz on the right. */
"use client";

import { useMemo } from "react";
import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { AssessmentFormSchema, AssessmentResultSchema, type AssessmentFormValues } from "../../types";
import { assessmentGenerateAction } from "../../actions/assessment";
import { assessmentMarkdown } from "../../lib/export";
import { parseScores, upsertScore, type ScoreEntry } from "../../lib/scores";
import { useTester } from "../../hooks/useTester";
import { TesterLayout } from "../TesterLayout";
import { ResultHeader } from "../TesterParts";
import { AssessmentQuiz } from "../quiz/AssessmentQuiz";
import { ScoreTrail } from "../quiz/ScoreTrail";

import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";

const DEFAULTS: AssessmentFormValues = {
  level: "B1",
  num_questions: 5,
  scenario: RANDOM_CHOICE,
  user_details: RANDOM_CHOICE,
  custom_instructions: "",
};

const SCORES_KEY = "linguistic.language-tester.assessment.scores.v1";

/** A fixed example for the empty state. It is in English on purpose, to show the format only. */
const SAMPLE = {
  text: "At a café, which sentence asks for the bill politely?",
  options: {
    A: "Bill, now.",
    B: "Could I have the bill, please?",
    C: "Give me the bill.",
    D: "Where is bill?",
  },
  correct: "B",
  explanation:
    "“Could I have … please?” is polite. “Bill, now.” and “Give me the bill.” sound rude, and “Where is bill?” is not correct English.",
} as const;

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

  const scores = usePersistedState<ScoreEntry[]>({ key: SCORES_KEY, initialValue: [] });
  const history = useMemo(() => parseScores(scores.value), [scores.value]);

  const recordScore = (score: number, total: number) => {
    const current = t.result;
    if (!current) return;
    const entry: ScoreEntry = {
      id: current.id ?? t.key,
      level: current.level ?? t.persisted.form.getValues("level"),
      score,
      total,
      savedAt: new Date().toISOString(),
    };
    scores.setValue((previous) => upsertScore(parseScores(previous), entry));
  };

  const examples = ["Ordering food at a café", "Asking for directions", "A job interview"].map((scenario) => ({
    label: scenario,
    onSelect: () => t.runWith({ scenario }),
  }));

  const emptyPanel = (
    <div className="space-y-4">
      <section aria-labelledby="tester-empty-title" className="space-y-4 rounded-xl border border-dashed border-border p-4 sm:p-6">
        <div className="space-y-1 text-center">
          <ListChecks className="mx-auto mb-2 h-8 w-8 text-muted-foreground" aria-hidden />
          <h2 id="tester-empty-title" className="text-base font-semibold">
            Your test appears here
          </h2>
          <p className="text-sm text-muted-foreground">
            Answer every question, check your score, then retry only the ones you missed.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-background p-3 text-sm">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Example question, in English, to show the format</p>
          <p className="font-medium">{SAMPLE.text}</p>
          <ul className="mt-2 space-y-1.5">
            {Object.entries(SAMPLE.options).map(([letter, text]) => (
              <li
                key={letter}
                className={
                  letter === SAMPLE.correct
                    ? "flex gap-2 rounded-md border border-success/50 bg-success/10 px-2.5 py-2"
                    : "flex gap-2 rounded-md border border-border px-2.5 py-2"
                }
              >
                <span className="font-mono text-xs text-muted-foreground">{letter}</span>
                <span className="min-w-0 flex-1">{text}</span>
                {letter === SAMPLE.correct && <span className="text-xs font-medium text-success">Correct</span>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-muted-foreground">
            <span className="font-medium text-foreground">Why: </span>
            {SAMPLE.explanation}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Or start with an example:</p>
          <div className="flex flex-wrap gap-2">
            {examples.map((example) => (
              <Button
                key={example.label}
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-9"
                disabled={t.tool.isPending || !t.pair.chosen}
                onClick={example.onSelect}
              >
                {example.label}
              </Button>
            ))}
          </div>
        </div>
      </section>
      <ScoreTrail entries={history} onClear={() => scores.clear()} />
    </div>
  );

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
            <AssessmentQuiz
              key={t.key}
              result={t.result}
              busy={t.tool.isPending}
              onProgress={(progress) => t.update((current) => ({ ...current, progress }))}
              onChecked={recordScore}
              onNextLevel={(level) => t.runWith({ level })}
            />
            <ScoreTrail entries={history} onClear={() => scores.clear()} />
          </div>
        ) : (
          emptyPanel
        )
      }
    />
  );
}
