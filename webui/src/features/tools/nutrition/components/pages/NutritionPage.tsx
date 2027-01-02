// Adopted design (design-lab, 2026-12-30). Differs on purpose: the answer comes first ("At a glance":
// score, top gaps, nutrients flagged high) before the full breakdown; recent checks are kept in this
// browser and can be reopened; one-tap examples fill an empty food box. Lines and colours use theme tokens.
// src/features/tools/nutrition/components/pages/NutritionPage.tsx
/**
 * Vitamin & Nutrition Checker page. A label or food photo and/or typed foods,
 * with an optional quantity and goal, run through the analyze Server Action.
 */
"use client";

import { useMemo, useState, type FormEvent } from "react";
import { HeartPulse } from "lucide-react";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { EmptyState } from "@/features/common/components/states";
import { Button } from "@/components/ui/button";
import { FileUploadField } from "../../../components/FileUploadField";
import { OptionalSection } from "../../../components/OptionalSection";
import { prepareImageForUpload } from "../../../lib/prepare-image";
import { analyzeNutritionAction } from "../../actions/analyze";
import { NutritionResult } from "../results/NutritionResult";
import { NutritionHistory } from "../history/NutritionHistory";
import { addCheck, checkLabel, parseHistory, type NutritionCheckEntry } from "../../lib/history";
import type { NutritionAnalysis } from "../../types";

const STORAGE_KEY = "tools.nutrition.v1";

const EXAMPLES: { label: string; text: string }[] = [
  { label: "Oats, banana and milk", text: "1 cup cooked oats, 1 banana, 200 ml milk" },
  { label: "Chicken and rice", text: "150 g grilled chicken breast, 1 cup cooked white rice, 1 cup steamed broccoli" },
];

function newCheckId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `check-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface NutritionDraft {
  food_text: string;
  quantity: string;
  goal: string;
}

const DEFAULT_DRAFT: NutritionDraft = { food_text: "", quantity: "", goal: "" };

export function NutritionPage() {
  const draft = usePersistedState<NutritionDraft>({
    key: `${STORAGE_KEY}.draft`,
    initialValue: DEFAULT_DRAFT,
  });
  const resultState = usePersistedState<NutritionAnalysis | null>({
    key: `${STORAGE_KEY}.result`,
    initialValue: null,
  });
  // Stored as unknown and parsed on read, so a damaged entry is skipped instead of breaking the page.
  const historyState = usePersistedState<unknown>({
    key: `${STORAGE_KEY}.history`,
    initialValue: [],
  });
  const checks = useMemo(() => parseHistory(historyState.value), [historyState.value]);
  const [showResultKey, setShowResultKey] = useState(0);
  // True while an older check from the list is on screen. Regenerate would then re-run the form, not that check.
  const [reopened, setReopened] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  const tool = useToolRequest<
    { file: File | null; food_text: string; quantity: string; goal: string },
    NutritionAnalysis
  >({
    run: async ({ file: uploadFile, food_text, quantity, goal }) => {
      const outcome = await analyzeNutritionAction(uploadFile, food_text, quantity, goal);
      if (!outcome.ok) throw new Error(outcome.error);
      return outcome.data;
    },
    onSuccess: (analysis) => {
      resultState.setValue(analysis);
      setReopened(false);
      const entry: NutritionCheckEntry = {
        id: newCheckId(),
        savedAt: new Date().toISOString(),
        label: checkLabel(analysis),
        score: analysis.health_score,
        result: analysis,
      };
      historyState.setValue((previous: unknown) => addCheck(parseHistory(previous), entry));
    },
  });

  const openCheck = (id: string) => {
    const entry = checks.find((item) => item.id === id);
    if (!entry) return;
    resultState.setValue(entry.result);
    tool.reset(); // a result from this visit would otherwise stay on screen
    setReopened(true);
    setFormError(null);
    setShowResultKey((key) => key + 1);
  };

  const update = (patch: Partial<NutritionDraft>) => draft.setValue({ ...draft.value, ...patch });

  // Shared by the form submit and the "Regenerate" action on the result.
  const runCheck = async () => {
    if (!file && !draft.value.food_text.trim()) {
      setFormError("Add a photo or type the foods you want checked.");
      return;
    }
    setFormError(null);
    let prepared: File | null = null;
    if (file) {
      setPreparing(true);
      try {
        prepared = await prepareImageForUpload(file);
      } catch (error) {
        setFormError(error instanceof Error ? error.message : "Could not read this photo.");
        return;
      } finally {
        setPreparing(false);
      }
    }
    tool.execute({
      file: prepared,
      food_text: draft.value.food_text,
      quantity: draft.value.quantity,
      goal: draft.value.goal,
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runCheck();
  };

  const detailsSummary =
    [draft.value.quantity.trim(), draft.value.goal.trim()].filter(Boolean).join(" · ") || "Nothing added";

  const reset = () => {
    draft.setValue(DEFAULT_DRAFT);
    resultState.clear();
    tool.reset(); // otherwise a result from this visit stays on screen after reset
    setReopened(false);
    setFile(null);
    setFormError(null);
  };

  const result = tool.data ?? resultState.value;
  // Regenerate needs something to re-run: a photo, or typed foods. After a reload the photo is gone.
  const canRegenerate = Boolean(file || draft.value.food_text.trim());

  return (
    <ExplainerPageShell
      title="Vitamin & Nutrition Checker"
      description="See what a meal or packaged food gives you and what it lacks: nutrients, vitamins, and gaps for your goal."
      hideHeading
      headerAction={
        <DraftStatus status={draft.status} onReset={reset} onClear={reset} disabled={tool.isPending} confirmReset />
      }
      busy={tool.isPending}
      busyLabel="Checking nutrients…"
      onStop={tool.cancel}
      hasResult={Boolean(resultState.value)}
      form={
        <form onSubmit={handleSubmit} className="space-y-4">
          <FileUploadField
            label="Label or food photo (optional)"
            htmlFor="nutrition_file"
            value={file}
            onChange={(next) => {
              setFile(next);
              if (next) setFormError(null);
            }}
            hint="A nutrition facts label works best. PNG, JPG, or WEBP."
            disabled={tool.isPending}
          />
          <TextareaField
            label="Or type the foods or label text"
            htmlFor="nutrition_food_text"
            placeholder="e.g. 1 cup cooked oats, 1 banana, 200 ml milk"
            value={draft.value.food_text}
            onChange={(event) => update({ food_text: event.target.value })}
            error={formError ?? undefined}
            disabled={tool.isPending}
            hint="List the foods, or paste the label text if the photo is unclear."
          />
          {!draft.value.food_text.trim() && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Try an example:</span>
              {EXAMPLES.map((example) => (
                <Button
                  key={example.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={tool.isPending}
                  onClick={() => update({ food_text: example.text })}
                >
                  {example.label}
                </Button>
              ))}
            </div>
          )}
          <OptionalSection title="Quantity and goal" summary={detailsSummary} disabled={tool.isPending}>
            <InputField
              label="Quantity or serving (optional)"
              htmlFor="nutrition_quantity"
              className="h-11 md:h-11 lg:h-8"
              placeholder="e.g. 1 bowl, 100 g, two slices"
              value={draft.value.quantity}
              onChange={(event) => update({ quantity: event.target.value })}
              disabled={tool.isPending}
            />
            <InputField
              label="Your goal (optional)"
              htmlFor="nutrition_goal"
              className="h-11 md:h-11 lg:h-8"
              placeholder="e.g. more iron, lower sodium, muscle building"
              value={draft.value.goal}
              onChange={(event) => update({ goal: event.target.value })}
              disabled={tool.isPending}
            />
          </OptionalSection>
          <FormActions
            isPending={tool.isPending || preparing}
            error={tool.error}
            submitLabel="Check Nutrients"
            submitPendingLabel="Checking nutrients…"
            note="Your photo and text are sent to an AI model. The app does not keep the photo. Your text, your last result and recent checks stay in this browser."
          />
        </form>
      }
      // Phones: recent checks sit under the form. Desktop: above the result, where they are seen
      // (the form column scrolls, so anything under it is out of sight). Only one shows at a time.
      history={
        <div className="lg:hidden">
          <NutritionHistory checks={checks} onOpen={openCheck} onClear={historyState.clear} disabled={tool.isPending} />
        </div>
      }
      showResultKey={showResultKey}
      result={
        <>
          <div className="max-lg:hidden">
            <NutritionHistory checks={checks} onOpen={openCheck} onClear={historyState.clear} disabled={tool.isPending} />
          </div>
          {result ? (
            <NutritionResult
              result={result}
              onRegenerate={canRegenerate && !reopened ? () => void runCheck() : undefined}
              regenerating={tool.isPending}
            />
          ) : (
            <EmptyState icon={HeartPulse} title="No nutrient check yet">
              Add a label photo or type the foods to see vitamins, minerals, and gaps. Try &quot;1 cup cooked oats, 1 banana, 200 ml milk&quot;.
            </EmptyState>
          )}
        </>
      }
    />
  );
}
