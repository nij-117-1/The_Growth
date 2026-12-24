// src/features/learning/conceptual-bridge/components/pages/ConceptualBridgePage.tsx
/**
 * Conceptual Bridge Builder, as a conversation. Each pair of concepts and its bridge is one
 * exchange in the thread; the inputs sit in their own box underneath. Saved as a session (see
 * ExplainerHubPage). The thread uses its own storage key, so older browser-saved bridges are not
 * read here.
 */
"use client";

import { Fragment } from "react";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { InputField } from "@/features/learning/explainer/components/fields";
import { ExplainerChat } from "@/features/learning/explainer/components/chat/ExplainerChat";
import { useExplainerThread } from "@/features/learning/explainer/hooks/useExplainerThread";
import { generateBridgeAction } from "../../actions/generate";
import { BridgeFormSchema, type BridgeFormValues, type BridgeResponse } from "../../types";
import { abstractionDepthOptions, randomConceptPair } from "../../lib/options";
import { ConceptualBridgeResult } from "../results/ConceptualBridgeResult";

const STORAGE_KEY = "learning.conceptual-bridge.v1";
const THREAD_KEY = "learning.conceptual-bridge.thread.v1";

const DEPTH_LABEL: Record<BridgeFormValues["abstraction_depth"], string> = {
  surface: "Surface",
  structural: "Structural",
  systemic: "Systemic",
};

const DEFAULTS: BridgeFormValues = {
  concept_a: "Photosynthesis",
  concept_b: "Blockchain",
  abstraction_depth: "structural",
};

export function ConceptualBridgePage() {
  const chat = useExplainerThread<BridgeFormValues, BridgeResponse>({
    schema: BridgeFormSchema,
    storageKey: STORAGE_KEY,
    historyKey: THREAD_KEY,
    defaults: DEFAULTS,
    run: generateBridgeAction,
    labelOf: (form) => `${form.concept_a} ↔ ${form.concept_b}`,
    detailsOf: (form) => DEPTH_LABEL[form.abstraction_depth],
    renderAnswer: (result, entryId) => (
      <ConceptualBridgeResult
        result={result}
        onAnswerChange={(answer) => chat.updateExchange(entryId, { ...result, learner_answer: answer })}
      />
    ),
  });

  const errors = chat.form.formState.errors;

  return (
    <ExplainerChat
      title="Conceptual Bridge Builder"
      description="Give two seemingly unrelated concepts and the builder will reveal the deep structural analogy between them."
      headerAction={
        <DraftStatus status={chat.status} onReset={chat.resetDraft} onClear={chat.clearDraft} disabled={chat.isPending} />
      }
      turns={chat.turns}
      pending={chat.pending}
      stopped={chat.stopped}
      busyLabel="Connecting concepts…"
      onStop={chat.stop}
      onClear={chat.clear}
      emptyTitle="No bridge yet"
      emptyDescription="Enter two concepts below and send them. Try Photosynthesis and Blockchain, or press Surprise me for a random pair."
      composer={
        <form onSubmit={chat.send} className="space-y-4">
          <InputField
            label="Concept A"
            htmlFor="bridge_concept_a"
            placeholder="e.g. Photosynthesis"
            autoComplete="off"
            enterKeyHint="next"
            disabled={chat.isPending}
            {...chat.form.register("concept_a")}
            error={errors.concept_a?.message}
          />
          <InputField
            label="Concept B"
            htmlFor="bridge_concept_b"
            placeholder="e.g. Blockchain"
            autoComplete="off"
            enterKeyHint="done"
            disabled={chat.isPending}
            {...chat.form.register("concept_b")}
            error={errors.concept_b?.message}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 sm:h-8"
            disabled={chat.isPending}
            onClick={() => {
              const [a, b] = randomConceptPair();
              chat.form.setValue("concept_a", a, { shouldDirty: true, shouldValidate: true });
              chat.form.setValue("concept_b", b, { shouldDirty: true, shouldValidate: true });
            }}
          >
            <Shuffle className="mr-2 h-4 w-4" />
            Surprise me with a pair
          </Button>
          {/* Three fixed options: a segmented radio group (44px targets) instead of a select. */}
          <fieldset disabled={chat.isPending} aria-describedby="bridge_depth_help" className="min-w-0 space-y-1.5">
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
                      {...chat.form.register("abstraction_depth")}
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
                errors.abstraction_depth ? "text-sm text-destructive sm:text-xs" : "text-sm text-muted-foreground sm:text-xs"
              }
            >
              {errors.abstraction_depth?.message ??
                "Surface: everyday resemblances. Structural: shared mechanisms. Systemic: whole-system dynamics."}
            </p>
          </fieldset>
          <FormActions
            isPending={chat.isPending}
            error={chat.error}
            submitLabel="Build the bridge"
            submitPendingLabel="Connecting concepts…"
          />
        </form>
      }
    />
  );
}
