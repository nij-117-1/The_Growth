// src/features/tools/nutrition/components/pages/NutritionPage.tsx
/**
 * Vitamin & Nutrition Checker page. A label or food photo and/or typed foods,
 * with an optional quantity and goal, run through the analyze Server Action.
 */
"use client";

import { useState, type FormEvent } from "react";
import { HeartPulse } from "lucide-react";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { FileUploadField } from "../../../components/FileUploadField";
import { OptionalSection } from "../../../components/OptionalSection";
import { prepareImageForUpload } from "../../../lib/prepare-image";
import { analyzeNutritionAction } from "../../actions/analyze";
import { NutritionResult } from "../results/NutritionResult";
import type { NutritionAnalysis } from "../../types";

const STORAGE_KEY = "tools.nutrition.v1";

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
    onSuccess: resultState.setValue,
  });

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
            note="Your photo and text are sent to an AI model. The app does not keep the photo; your text and last result are saved as a draft."
          />
        </form>
      }
      result={
        result ? (
          <NutritionResult
            result={result}
            onRegenerate={canRegenerate ? () => void runCheck() : undefined}
            regenerating={tool.isPending}
          />
        ) : (
          <EmptyResult
            icon={HeartPulse}
            title="No nutrient check yet"
            description='Add a label photo or type the foods to see vitamins, minerals, and gaps. Try "1 cup cooked oats, 1 banana, 200 ml milk".'
          />
        )
      }
    />
  );
}
