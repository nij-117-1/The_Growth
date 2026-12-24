// src/features/tools/ingredients/components/pages/IngredientsPage.tsx
/**
 * Ingredients Checker tool page. Photo + optional manual text wired to the
 * check Server Action with loading/error UX and persisted drafts.
 */
"use client";

import { useState, type FormEvent } from "react";
import { Apple } from "lucide-react";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { FileUploadField } from "../../../components/FileUploadField";
import { prepareImageForUpload } from "../../../lib/prepare-image";
import { ingredientsResultToMarkdown } from "../../lib/to-markdown";
import { checkIngredientsAction } from "../../actions/check";
import { IngredientsResult } from "../results/IngredientsResult";
import type {
  IngredientAnalysisResponse,
  IngredientCheckPayload,
} from "../../types";

const STORAGE_KEY = "tools.ingredients.v1";
const DEFAULT_MANUAL_TEXT = "";

export function IngredientsPage() {
  const manualText = usePersistedState<string>({
    key: `${STORAGE_KEY}.manual_text`,
    initialValue: DEFAULT_MANUAL_TEXT,
  });
  // Kept apart from the text so it stays for the next product.
  const avoid = usePersistedState<string>({ key: `${STORAGE_KEY}.avoid`, initialValue: "" });
  const resultState = usePersistedState<IngredientAnalysisResponse | null>({
    key: `${STORAGE_KEY}.result`,
    initialValue: null,
  });
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const [preparing, setPreparing] = useState(false);

  const tool = useToolRequest<IngredientCheckPayload, IngredientAnalysisResponse>({
    run: async ({ file: uploadFile, manual_text: manualTextValue, avoid: avoidValue }) => {
      const outcome = await checkIngredientsAction(uploadFile, manualTextValue, avoidValue);
      if (!outcome.ok) throw new Error(outcome.error);
      return outcome.data;
    },
    onSuccess: resultState.setValue,
  });

  const runCheck = async () => {
    if (!file && !manualText.value.trim()) {
      // Shown next to the Analyze button, not under the optional photo field.
      setInputError("Add a photo or type the ingredients to analyze.");
      return;
    }
    setInputError(null);
    setFileError(null);
    let prepared: File | null = null;
    if (file) {
      setPreparing(true);
      try {
        prepared = await prepareImageForUpload(file);
      } catch (error) {
        setFileError(error instanceof Error ? error.message : "Could not read this photo.");
        return;
      } finally {
        setPreparing(false);
      }
    }
    tool.execute({ file: prepared, manual_text: manualText.value, avoid: avoid.value });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runCheck();
  };

  const reset = () => {
    manualText.setValue(DEFAULT_MANUAL_TEXT);
    avoid.clear();
    resultState.clear();
    tool.reset();
    setFile(null);
    setFileError(null);
    setInputError(null);
  };

  const result = tool.data ?? resultState.value;

  // After a reload the photo is gone, so there may be nothing to run again.
  const canRegenerate = Boolean(file || manualText.value.trim());

  return (
    <ExplainerPageShell
      title="Ingredients Checker"
      description="Know what is in a packaged food before you buy or eat it: a 1–5 score, the reasons, and allergens to watch."
      busy={tool.isPending}
      busyLabel="Reading label…"
      onStop={tool.cancel}
      hasResult={Boolean(resultState.value)}
      headerAction={
        <DraftStatus
          status={manualText.status}
          onReset={reset}
          onClear={reset}
          disabled={tool.isPending}
          confirmReset
        />
      }
      form={
        <form onSubmit={handleSubmit} className="space-y-4">
          <FileUploadField
            label="Ingredients photo (optional)"
            htmlFor="ingredients_file"
            value={file}
            onChange={(next) => {
              setFile(next);
              if (next) {
                setFileError(null);
                setInputError(null);
              }
            }}
            error={fileError ?? undefined}
            hint="PNG, JPG, or WEBP. Large photos are resized automatically before upload."
            disabled={tool.isPending}
          />
          <TextareaField
            label="Or type the ingredients"
            htmlFor="manual_text"
            placeholder="e.g. water, sugar, citric acid"
            value={manualText.value}
            onChange={(event) => {
              manualText.setValue(event.target.value);
              if (event.target.value.trim()) setInputError(null);
            }}
            disabled={tool.isPending}
            hint="Type or paste the ingredient list. Use it alone or with a photo."
          />
          <InputField
            label="Things you avoid (optional)"
            htmlFor="ingredients_avoid"
            placeholder="e.g. peanuts, milk, gelatine"
            className="h-11 md:h-11 lg:h-8"
            value={avoid.value}
            onChange={(event) => avoid.setValue(event.target.value)}
            disabled={tool.isPending}
            hint="Allergies or diet. Matches are shown first."
          />
          <FormActions
            note="Your photo and text are sent to an AI model. The app does not keep the photo; your text and last result are saved as a draft."
            isPending={tool.isPending || preparing}
            error={inputError ?? tool.error}
            submitLabel="Analyze Ingredients"
            submitPendingLabel="Reading label…"
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4 max-lg:[&_[role=toolbar]_button]:h-11">
            <ResultActions
              getText={() => ingredientsResultToMarkdown(result)}
              filename="ingredients-check"
              onRegenerate={canRegenerate ? () => void runCheck() : undefined}
              disabled={tool.isPending}
            />
            <IngredientsResult result={result} />
          </div>
        ) : (
          <EmptyResult
            icon={Apple}
            title="No analysis yet"
            description="Add a photo or paste the list. Try: wheat flour, sugar, palm oil, whey powder, soy lecithin."
          />
        )
      }
    />
  );
}
