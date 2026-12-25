/** Reply Helper: paste a message, understand it, and answer it. */
"use client";

import { useMemo } from "react";
import { Mail } from "lucide-react";
import { useWatch } from "react-hook-form";
import { z } from "zod";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { explainMessageAction } from "../actions/reply";
import { INTENT_MAX, MESSAGE_MAX, ReplyFormSchema, ReplySchema, type ReplyForm } from "../lib/reply";
import { DraftChecker } from "./DraftChecker";
import { ReplyResultView } from "./ReplyResultView";

const DEFAULTS: ReplyForm = { message: "", intent: "" };

const OutcomeSchema = ReplySchema.extend({ targetLanguage: z.string(), nativeLanguage: z.string(), request: ReplyFormSchema });
type Outcome = z.infer<typeof OutcomeSchema>;

async function runReply(values: ReplyForm): Promise<Outcome> {
  const response = await explainMessageAction(values);
  if (!response.ok) throw new Error(response.error);
  return { ...response.data, request: values };
}

export function ReplyPage() {
  const persisted = usePersistedForm<ReplyForm, Outcome>({
    schema: ReplyFormSchema as z.ZodType<ReplyForm>,
    storageKey: "linguistic.reply.v1",
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<ReplyForm, Outcome>({ run: runReply, onSuccess: persisted.setResult });
  const pair = useToolLanguagePair();
  const { form } = persisted;
  const errors = form.formState.errors;
  const values = useWatch({ control: form.control });
  const result = useMemo(() => OutcomeSchema.safeParse(persisted.result).data ?? null, [persisted.result]);
  const stale =
    result !== null &&
    (result.request.message !== values.message?.trim() ||
      result.request.intent !== values.intent?.trim() ||
      result.targetLanguage !== pair.targetLanguage ||
      result.nativeLanguage !== pair.nativeLanguage);

  return (
    <ExplainerPageShell
      title="Reply Helper"
      description="Paste a message, email or form. Learn what it says, what it asks, and how to answer."
      busy={tool.isPending}
      busyLabel="Reading the message…"
      onStop={tool.cancel}
      hasResult={Boolean(result)}
      backLabel="Another message"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={() => {
            tool.reset();
            persisted.resetDraft();
          }}
          onClear={() => {
            tool.reset();
            persisted.clearDraft();
          }}
          disabled={tool.isPending}
          confirmReset
        />
      }
      form={
        <form onSubmit={form.handleSubmit(tool.execute)} className="space-y-4" noValidate>
          <ToolLanguagePair />
          <TextareaField
            label="Message you received"
            htmlFor="message"
            dir="auto"
            maxLength={MESSAGE_MAX}
            placeholder="Paste it here"
            hint="Remove names, account numbers or anything private first."
            disabled={tool.isPending}
            {...form.register("message")}
            error={errors.message?.message}
          />
          <TextareaField
            label="I want to say… (optional)"
            htmlFor="intent"
            dir="auto"
            maxLength={INTENT_MAX}
            placeholder={`In ${pair.chosen ? pair.nativeLanguage : "your own language"}, e.g. yes, but Friday is better`}
            disabled={tool.isPending}
            {...form.register("intent")}
            error={errors.intent?.message}
          />
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Explain and draft replies"
            submitPendingLabel="Reading…"
            note="The message, your text and your language pair are sent to an AI model. The draft is kept in this browser until you clear it."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            {stale && !tool.isPending && (
              <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
                This result is from before your changes. Press the button again to update it.
              </p>
            )}
            <ReplyResultView result={result} targetLanguage={result.targetLanguage} />
            <DraftChecker key={result.request.message} message={result.request.message} />
          </div>
        ) : (
          <EmptyResult
            icon={Mail}
            title="The meaning and replies will appear here"
            description="Try a message such as “明日の会議は3時でいいですか” or a note from your landlord. You get its meaning, what is asked, and three replies to copy."
          />
        )
      }
    />
  );
}
