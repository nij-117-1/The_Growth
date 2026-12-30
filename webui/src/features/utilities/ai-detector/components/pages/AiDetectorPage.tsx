/**
 * AI Detector page: one text box on the left; the estimate, the rewrite and the
 * before/after comparison on the right.
 */
"use client";

import { useState, type FormEvent } from "react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { Button } from "@/components/ui/button";
import { useAiDetectorWizard } from "../../hooks/useAiDetectorWizard";
import { countWords, DetectFormSchema, SHORT_TEXT_WORDS } from "../../types";
import { AiDetectorResultPanel } from "./AiDetectorResultPanel";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the checked text is shown again with
// the phrases the model flagged marked in place (MarkedTextCard), so the person sees where, not only
// a list of quotes; the example button explains why it is off once text is typed; the rest keeps the
// shared two-column shell, the single "Check text" action and the existing rewrite flow.
export function AiDetectorPage() {
  const wizard = useAiDetectorWizard();
  const { draft, hydrated, text, isBusy, patch } = wizard;
  const [errors, setErrors] = useState<{ text_to_check?: string; additional_comments?: string }>({});

  const words = countWords(text);
  const changed = draft.detect !== null && text.trim() !== draft.originalText.trim();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (isBusy || !hydrated) return;
    const parsed = DetectFormSchema.safeParse({
      text_to_check: text,
      additional_comments: draft.context ?? "",
    });
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      setErrors({
        text_to_check: fields.text_to_check?.[0],
        additional_comments: fields.additional_comments?.[0],
      });
      return;
    }
    setErrors({});
    wizard.humanize.reset();
    wizard.recheck.reset();
    wizard.detect.execute(parsed.data);
  }

  return (
    <ExplainerPageShell
      title="AI Detector"
      description="See how AI-written your text reads and why, then rewrite it in a more natural voice. Detection is an estimate, never proof of who wrote something."
      busy={isBusy}
      busyLabel={
        wizard.humanize.isPending
          ? "Rewriting your text…"
          : wizard.recheck.isPending
            ? "Checking the rewrite…"
            : "Checking your text…"
      }
      onStop={wizard.cancel}
      backLabel="Edit text"
      hasResult={draft.detect !== null}
      headerAction={
        <DraftStatus
          status={wizard.persistStatus}
          onReset={wizard.startOver}
          onClear={wizard.startOver}
          disabled={isBusy}
          confirmReset
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <TextareaField
              label="Your text"
              htmlFor="text_to_check"
              placeholder="Paste an email, essay, post or report…"
              className="min-h-48"
              value={text}
              onChange={(event) => {
                patch({ text: event.target.value });
                if (errors.text_to_check) setErrors({});
              }}
              disabled={!hydrated || isBusy}
              hint={
                words === 0
                  ? "Longer samples (80 words or more) give a steadier estimate."
                  : words < SHORT_TEXT_WORDS
                    ? `${words} ${words === 1 ? "word" : "words"}. Short text is very hard to judge, so treat the score with extra caution.`
                    : `${words.toLocaleString("en-US")} words`
              }
              error={errors.text_to_check}
            />
            {changed && (
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span role="status">Text changed since the last check.</span>
                <Button
                  type="button"
                  variant="link"
                  className="h-11 px-0 text-xs lg:h-6"
                  disabled={isBusy}
                  onClick={() => patch({ text: draft.originalText })}
                >
                  Restore checked text
                </Button>
              </div>
            )}
          </div>
          <details className="group rounded-lg border border-border">
            <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Add context (optional)
            </summary>
            <div className="p-3 pt-0">
              <TextareaField
                label="Context"
                htmlFor="additional_comments"
                placeholder="Where the text came from, or what worries you about it…"
                value={draft.context ?? ""}
                onChange={(event) => patch({ context: event.target.value })}
                disabled={!hydrated || isBusy}
                error={errors.additional_comments}
              />
            </div>
          </details>
          <FormActions
            isPending={wizard.detect.isPending}
            disabled={!hydrated || isBusy}
            error={wizard.detect.error}
            submitLabel="Check text"
            submitPendingLabel="Checking…"
            note="Your text is sent to the AI model when you press Check."
          />
        </form>
      }
      result={<AiDetectorResultPanel wizard={wizard} />}
    />
  );
}
