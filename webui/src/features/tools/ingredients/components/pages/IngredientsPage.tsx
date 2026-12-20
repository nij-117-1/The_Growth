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
import { TextareaField } from "@/features/learning/explainer/components/fields";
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
  const resultState = usePersistedState<IngredientAnalysisResponse | null>({
    key: `${STORAGE_KEY}.result`,
    initialValue: null,
  });
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const tool = useToolRequest<IngredientCheckPayload, IngredientAnalysisResponse>({
    run: ({ file: uploadFile, manual_text: manualTextValue }) =>
      checkIngredientsAction(uploadFile, manualTextValue),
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
      try {
        prepared = await prepareImageForUpload(file);
      } catch (error) {
        setFileError(error instanceof Error ? error.message : "Could not read this photo.");
        return;
      }
    }
    tool.execute({ file: prepared, manual_text: manualText.value });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runCheck();
  };

  const reset = () => {
    manualText.setValue(DEFAULT_MANUAL_TEXT);
    resultState.clear();
    setFile(null);
    setFileError(null);
    setInputError(null);
  };

  const result = tool.data ?? resultState.value;

  return (
    <ExplainerPageShell
      title="Ingredients Checker"
      description="Upload a photo of a product's ingredients list and get a clear 1–5 health score with the reasons behind it."
      busy={tool.isPending}
      busyLabel="Reading label…"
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
          <p className="text-sm text-muted-foreground">
            Your photo and text are sent to an AI model to read the label. The app does not keep the photo. Your text and last result are kept as a draft.
          </p>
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
            label="Ingredients text"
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
          <FormActions
            isPending={tool.isPending}
            error={inputError ?? tool.error}
            submitLabel="Analyze Ingredients"
            submitPendingLabel="Reading label…"
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() => ingredientsResultToMarkdown(result)}
              filename="ingredients-check"
              onRegenerate={() => void runCheck()}
              disabled={tool.isPending}
            />
            <IngredientsResult result={result} />
          </div>
        ) : (
          <EmptyResult
            icon={Apple}
            title="No analysis yet"
            description="Upload a photo or paste the ingredients to get a health score. Try: water, sugar, citric acid."
          />
        )
      }
    />
  );
}
