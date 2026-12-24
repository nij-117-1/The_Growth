/**
 * State for the AI Detector: the saved draft (text, settings, results) and the
 * two runs. "Check" scores the text. "Humanize" rewrites it and then scores the
 * rewrite, so the user sees before and after from one click.
 */
"use client";

import { useCallback } from "react";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { detectTextAction } from "../actions/detect";
import { humanizeTextAction } from "../actions/humanize";
import {
  formatDetectionFeedback,
  INITIAL_WIZARD_DRAFT,
  WIZARD_STORAGE_KEY,
  type ActionResult,
  type DetectFormValues,
  type HumanizeFormValues,
  type WizardDraft,
} from "../types";

/** Turns a returned error back into a client-side throw, which keeps its message. */
function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

const runDetect = async (values: DetectFormValues) => unwrap(await detectTextAction(values));
const runHumanize = async (values: HumanizeFormValues) => unwrap(await humanizeTextAction(values));

export function useAiDetectorWizard() {
  const { value: draft, setValue, status, clear, hydrated } = usePersistedState<WizardDraft>({
    key: WIZARD_STORAGE_KEY,
    initialValue: INITIAL_WIZARD_DRAFT,
  });

  const patch = useCallback(
    (partial: Partial<WizardDraft>) => setValue((previous) => ({ ...previous, ...partial })),
    [setValue]
  );

  const detect = useToolRequest({
    run: runDetect,
    onSuccess: (result, input) => {
      // Older rewrite and re-check belong to other text.
      patch({ detect: result, originalText: input.text_to_check, humanize: null, recheck: null });
    },
  });

  const recheck = useToolRequest({
    run: runDetect,
    onSuccess: (result) => patch({ recheck: result }),
  });

  const humanize = useToolRequest({
    run: runHumanize,
    onSuccess: (result) => {
      patch({ humanize: result, recheck: null });
      recheck.execute({ text_to_check: result.humanized_text, additional_comments: "" });
    },
  });

  const text = draft.text ?? draft.originalText;
  const tone = draft.tone ?? "conversational";
  const instructions = draft.instructions ?? "";

  /** First rewrite uses the checked text; "again" improves the latest rewrite. */
  function runRewrite(again: boolean) {
    const source = again ? draft.humanize?.humanized_text : draft.originalText;
    const feedback = again ? (draft.recheck ?? draft.detect) : draft.detect;
    if (!source || !feedback) return;
    recheck.reset();
    humanize.execute({
      ai_text: source,
      target_tone: tone,
      detection_feedback: formatDetectionFeedback(feedback),
      additional_comments: instructions.slice(0, 2000),
    });
  }

  function recheckRewrite() {
    if (!draft.humanize) return;
    recheck.execute({ text_to_check: draft.humanize.humanized_text, additional_comments: "" });
  }

  function startOver() {
    detect.reset();
    humanize.reset();
    recheck.reset();
    clear();
  }

  return {
    draft,
    hydrated,
    persistStatus: status,
    text,
    tone,
    instructions,
    patch,
    detect,
    humanize,
    recheck,
    isBusy: detect.isPending || humanize.isPending || recheck.isPending,
    runRewrite,
    recheckRewrite,
    cancel: () => {
      detect.cancel();
      humanize.cancel();
      recheck.cancel();
    },
    startOver,
  };
}

export type AiDetectorWizard = ReturnType<typeof useAiDetectorWizard>;
