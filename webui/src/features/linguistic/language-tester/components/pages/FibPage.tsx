/** Fill in the blank: form on the left, the sentences on the right. */
"use client";

import { TextCursorInput } from "lucide-react";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { FibFormSchema, FibResultSchema, type FibFormValues } from "../../types";
import { fibGenerateAction } from "../../actions/fib";
import { fibMarkdown } from "../../lib/export";
import { useTester } from "../../hooks/useTester";
import { TesterLayout } from "../TesterLayout";
import { ResultHeader, TesterEmpty } from "../TesterParts";
import { FibQuiz } from "../quiz/FibQuiz";

import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";

const DEFAULTS: FibFormValues = {
  level: "B1",
  num_questions: 5,
  scenario: RANDOM_CHOICE,
  user_details: RANDOM_CHOICE,
  custom_instructions: "",
};

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the gap is shown inside the sentence
// and the answer is typed there; correct sentences shrink to one line; a finished set shows a summary
// with the missed sentences and the next step; hints go in steps (hint, first letter, answer). The
// settings form is still the shared TesterLayout, so it stays above the sentences on phones.
export function FibPage() {
  const savedLevel = useLanguagePair().profile.level;
  const defaults = { ...DEFAULTS, level: savedLevel ?? DEFAULTS.level };
  const t = useTester({
    schema: FibFormSchema,
    resultSchema: FibResultSchema,
    storageKey: "linguistic.language-tester.fib.v1",
    defaults,
    action: fibGenerateAction,
  });
  useFollowLevel("fib", true, (level) => t.persisted.form.setValue("level", level));

  const examples = ["At the pharmacy", "Booking a hotel room", "Shopping for clothes"].map((scenario) => ({
    label: scenario,
    onSelect: () => t.runWith({ scenario }),
  }));

  return (
    <TesterLayout
      title="Fill in the Blank"
      description="Practise recalling words, not just recognising them. Type the missing word and learn from each mistake."
      form={t.persisted.form}
      status={t.persisted.status}
      onReset={t.reset}
      onClear={t.clear}
      onSubmit={() => void t.submit()}
      onStop={t.tool.cancel}
      isPending={t.tool.isPending}
      error={t.tool.error}
      pairChosen={t.pair.chosen}
      submitLabel="Start practice"
      pendingLabel="Writing sentences…"
      privacyNote="Your language pair and these settings are sent to the AI model. An answer that is not an exact match is sent too, to be graded."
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
              getText={() => fibMarkdown(t.result!)}
              filename="fill-in-the-blank"
              onNew={() => void t.submit()}
              busy={t.tool.isPending}
            />
            <FibQuiz
              key={t.key}
              result={t.result}
              onAnswer={(index, change) =>
                t.update((current) => ({
                  ...current,
                  progress: { ...current.progress, [index]: change(current.progress?.[index] ?? { answer: "" }) },
                }))
              }
              onRestart={(progress) => t.update((current) => ({ ...current, progress }))}
            />
          </div>
        ) : (
          <TesterEmpty
            icon={TextCursorInput}
            title="Your sentences appear here"
            description={
              t.pair.chosen
                ? "Each sentence has one gap and a short clue about its meaning. Type the missing word and press Enter to check. Ask for a hint or the first letter if you are stuck."
                : "Choose a language pair first. Then each sentence has one gap to fill in, with a clue about its meaning."
            }
            disabled={t.tool.isPending || !t.pair.chosen}
            examples={examples}
          />
        )
      }
    />
  );
}
