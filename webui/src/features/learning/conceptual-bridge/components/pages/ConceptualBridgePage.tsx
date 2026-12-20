// src/features/learning/conceptual-bridge/components/pages/ConceptualBridgePage.tsx
/**
 * Conceptual Bridge Builder page: connect two unrelated concepts through a
 * deep structural analogy.
 */
"use client";

import { Fragment, useMemo } from "react";
import { useWatch } from "react-hook-form";
import { Link2, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { newSeed } from "@/lib/seed";
import { generateBridgeAction } from "../../actions/generate";
import {
  BridgeFormSchema,
  SavedBridgeSchema,
  type BridgeFormValues,
  type BridgeResponse,
  type SavedBridge,
} from "../../types";
import { abstractionDepthOptions, randomConceptPair } from "../../lib/options";
import {
  addToHistory,
  inputsChanged,
  replaceInHistory,
  sanitizeHistory,
} from "../../lib/history";
import { ConceptualBridgeResult } from "../results/ConceptualBridgeResult";
import { BridgeHistory } from "../history/BridgeHistory";

const STORAGE_KEY = "learning.conceptual-bridge.v1";
const HISTORY_KEY = "learning.conceptual-bridge.history.v1";
const NO_HISTORY: SavedBridge[] = [];

const DEFAULTS: BridgeFormValues = {
  concept_a: "Photosynthesis",
  concept_b: "Blockchain",
  abstraction_depth: "structural",
};

export function ConceptualBridgePage() {
  const persisted = usePersistedForm<BridgeFormValues, BridgeResponse>({
    schema: BridgeFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const history = usePersistedState<SavedBridge[]>({
    key: HISTORY_KEY,
    initialValue: NO_HISTORY,
  });
  const savedList = useMemo(() => sanitizeHistory(history.value), [history.value]);

  const tool = useToolRequest<BridgeFormValues, BridgeResponse>({
    run: generateBridgeAction,
    onSuccess: (fresh) => {
      const entry = {
        ...fresh,
        id: newSeed("bridge"),
        generated_at: new Date().toISOString(),
      };
      persisted.setResult(entry);
      const parsed = SavedBridgeSchema.safeParse(entry);
      if (parsed.success) {
        history.setValue((prev) => addToHistory(sanitizeHistory(prev), parsed.data));
      }
    },
  });

  const errors = persisted.form.formState.errors;
  const result = persisted.result;

  // Watch the three inputs so the result can say when they no longer match it.
  const control = persisted.form.control;
  const watchedA = useWatch({ control, name: "concept_a" });
  const watchedB = useWatch({ control, name: "concept_b" });
  const watchedDepth = useWatch({ control, name: "abstraction_depth" });
  const stale = inputsChanged(result, {
    concept_a: watchedA ?? "",
    concept_b: watchedB ?? "",
    abstraction_depth: watchedDepth ?? "",
  });

  function handleAnswerChange(answer: string) {
    const current = persisted.result;
    if (!current) return;
    const next = { ...current, learner_answer: answer };
    persisted.setResult(next);
    const parsed = SavedBridgeSchema.safeParse(next);
    if (parsed.success) {
      history.setValue((prev) => replaceInHistory(sanitizeHistory(prev), parsed.data));
    }
  }

  function openSaved(entry: SavedBridge) {
    persisted.form.setValue("concept_a", entry.concept_a, { shouldDirty: true, shouldValidate: true });
    persisted.form.setValue("concept_b", entry.concept_b, { shouldDirty: true, shouldValidate: true });
    persisted.form.setValue("abstraction_depth", entry.abstraction_depth, {
      shouldDirty: true,
      shouldValidate: true,
    });
    persisted.setResult(entry);
  }

  return (
    <ExplainerPageShell
      title="Conceptual Bridge Builder"
      description="Give two seemingly unrelated concepts and the builder will reveal the deep structural analogy between them."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      busy={tool.isPending}
      busyLabel="Connecting concepts…"
      hasResult={Boolean(result)}
      form={
        <div className="space-y-4">
          <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
            <InputField
              label="Concept A"
              htmlFor="bridge_concept_a"
              placeholder="e.g. Photosynthesis"
              autoComplete="off"
              enterKeyHint="next"
              disabled={tool.isPending}
              {...persisted.form.register("concept_a")}
              error={errors.concept_a?.message}
            />
            <InputField
              label="Concept B"
              htmlFor="bridge_concept_b"
              placeholder="e.g. Blockchain"
              autoComplete="off"
              enterKeyHint="done"
              disabled={tool.isPending}
              {...persisted.form.register("concept_b")}
              error={errors.concept_b?.message}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 sm:h-8"
              disabled={tool.isPending}
              onClick={() => {
                const [a, b] = randomConceptPair();
                persisted.form.setValue("concept_a", a, { shouldDirty: true, shouldValidate: true });
                persisted.form.setValue("concept_b", b, { shouldDirty: true, shouldValidate: true });
              }}
            >
              <Shuffle className="mr-2 h-4 w-4" />
              Surprise me with a pair
            </Button>
            {/* Three fixed options: a segmented radio group (44px targets) instead of a select. */}
            <fieldset
              disabled={tool.isPending}
              aria-describedby="bridge_depth_help"
              className="min-w-0 space-y-1.5"
            >
              <legend className="text-sm font-medium">Abstraction Depth</legend>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted/40 p-1">
                {abstractionDepthOptions.map((option) => {
                  const id = `bridge_depth_${option.value}`;
                  return (
                    <Fragment key={option.value}>
                      <input
                        id={id}
                        type="radio"
                        value={option.value}
                        className="peer sr-only"
                        {...persisted.form.register("abstraction_depth")}
                      />
                      <label
                        htmlFor={id}
                        className="flex min-h-11 cursor-pointer items-center justify-center rounded-md px-2 text-center text-sm font-medium transition-colors hover:bg-background/60 peer-checked:bg-background peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
                      >
                        {option.label}
                      </label>
                    </Fragment>
                  );
                })}
              </div>
              <p
                id="bridge_depth_help"
                className={
                  errors.abstraction_depth
                    ? "text-sm text-destructive sm:text-xs"
                    : "text-sm text-muted-foreground sm:text-xs"
                }
              >
                {errors.abstraction_depth?.message ??
                  "Surface: everyday resemblances. Structural: shared mechanisms. Systemic: whole-system dynamics."}
              </p>
            </fieldset>
            <FormActions
              isPending={tool.isPending}
              error={tool.error}
              submitLabel="Build the bridge"
              submitPendingLabel="Connecting concepts…"
            />
          </form>
          <BridgeHistory
            entries={savedList}
            onOpen={openSaved}
            onClear={() => history.setValue(NO_HISTORY)}
            disabled={tool.isPending}
          />
        </div>
      }
      result={
        result ? (
          <ConceptualBridgeResult
            result={result}
            busy={tool.isPending}
            stale={stale}
            onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
            onAnswerChange={handleAnswerChange}
          />
        ) : (
          <EmptyResult
            icon={Link2}
            title="No bridge yet"
            description="Enter two concepts and the builder will draw the analogy between them. Try Photosynthesis and Blockchain, or press Surprise me for a random pair."
          />
        )
      }
    />
  );
}
