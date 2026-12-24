// src/features/tools/social-posts/components/pages/SocialPostsPage.tsx
/**
 * Social Media Post Generator tool page. Persisted form wired to the
 * generate Server Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { Megaphone } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  CustomSelectField,
  SliderField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { platformOptions } from "../../lib/options";
import { postsToMarkdown } from "../../lib/to-markdown";
import { SocialPostFormSchema, type SocialPostResponse } from "../../types";
import { generateSocialPostsAction } from "../../actions/generate";
import { unwrapResult } from "@/features/tools/lib/action-result";
import { SocialPostsResult } from "../results/SocialPostsResult";

type SocialPostFormValues = z.infer<typeof SocialPostFormSchema>;

const STORAGE_KEY = "tools.social-posts.generate.v1";

const DEFAULTS: SocialPostFormValues = {
  system_prompt: "",
  platform: RANDOM_CHOICE,
  user_query: "",
  chat_history: "",
  liked_post_examples: "",
  num_suggestions: 3,
};

/** Filled in only when the user asks for it, so demo text is never sent by accident. */
const EXAMPLE = {
  user_query: "Why failing fast saves a software team weeks of rework.",
  system_prompt: "A witty, tech-savvy ghostwriter for SaaS founders. Short sentences, no buzzwords.",
  platform: "LinkedIn",
};

const runAction = async (values: SocialPostFormValues) => unwrapResult(await generateSocialPostsAction(values));

export function SocialPostsPage() {
  const persisted = usePersistedForm<SocialPostFormValues, SocialPostResponse>({
    schema: SocialPostFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<SocialPostFormValues, SocialPostResponse>({
    run: runAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  const [topic, voice] = persisted.form.watch(["user_query", "system_prompt"]);
  const submit = persisted.form.handleSubmit(tool.execute);

  function useExample() {
    for (const key of ["user_query", "system_prompt", "platform"] as const) {
      persisted.form.setValue(key, EXAMPLE[key], { shouldDirty: true, shouldValidate: true });
    }
  }

  function likePost(post: string): boolean {
    const liked = persisted.form.getValues("liked_post_examples");
    if (liked.includes(post)) return true;
    const next = liked ? `${liked}\n\n---\n\n${post}` : post;
    if (next.length > 3000) return false;
    persisted.form.setValue("liked_post_examples", next, { shouldDirty: true });
    return true;
  }

  // Reset and clear must also drop the output of the current run, not only the saved copy.
  function resetAll() {
    tool.reset();
    persisted.resetDraft();
  }
  function clearAll() {
    tool.reset();
    persisted.clearDraft();
  }

  return (
    <ExplainerPageShell
      title="Social Media Post Generator"
      description="Turn one idea into ready-to-paste posts that fit the platform and sound like you."
      hasResult={Boolean(result) && !tool.error}
      busy={tool.isPending}
      busyLabel="Writing posts. This can take a few seconds."
      onStop={tool.cancel}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={resetAll}
          onClear={clearAll}
          disabled={tool.isPending}
          confirmReset
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4" noValidate>
          {!topic && !voice && (
            <Button type="button" variant="link" className="h-11 md:h-11 px-0 lg:h-8" onClick={useExample} disabled={tool.isPending}>
              Try an example
            </Button>
          )}
          <TextareaField
            label="What is the post about?"
            htmlFor="user_query"
            placeholder="An idea, a launch, a lesson you learned…"
            disabled={tool.isPending}
            {...persisted.form.register("user_query")}
            error={errors.user_query?.message}
          />
          <CustomSelectField
            label="Platform"
            name="platform"
            htmlFor="platform"
            control={persisted.form.control}
            options={platformOptions}
            disabled={tool.isPending}
            error={errors.platform?.message}
            hint="Random picks one. Other / Custom lets you type any platform."
            customPlaceholder="e.g. Pinterest"
          />
          <TextareaField
            label="Your voice (optional)"
            htmlFor="system_prompt"
            placeholder="e.g. Friendly founder, short sentences, no buzzwords"
            disabled={tool.isPending}
            {...persisted.form.register("system_prompt")}
            error={errors.system_prompt?.message}
          />
          <OptionalFields label="More options (examples, history, count)">
            <TextareaField
              label="Posts you liked (optional)"
              htmlFor="liked_post_examples"
              placeholder="Paste posts whose style you want…"
              disabled={tool.isPending}
              {...persisted.form.register("liked_post_examples")}
              error={errors.liked_post_examples?.message}
            />
            <TextareaField
              label="Earlier context (optional)"
              htmlFor="chat_history"
              placeholder="What you posted or discussed before…"
              disabled={tool.isPending}
              {...persisted.form.register("chat_history")}
              error={errors.chat_history?.message}
            />
            <SliderField
              label="Number of posts"
              name="num_suggestions"
              htmlFor="num_suggestions"
              control={persisted.form.control}
              min={1}
              max={10}
              disabled={tool.isPending}
              formatValue={(value) => `${value} post${value === 1 ? "" : "s"}`}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate posts"
            submitPendingLabel="Writing posts…"
            note="AI-generated. Everything you type in this form is sent to the AI model."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() => postsToMarkdown(result)}
              filename="social-posts"
              onRegenerate={submit}
              disabled={tool.isPending}
            />
            <SocialPostsResult result={result} onLike={likePost} />
          </div>
        ) : (
          <EmptyResult
            icon={Megaphone}
            title="No posts yet"
            description="For example, “Why failing fast saves a team weeks of rework” on LinkedIn gives 3 drafts with line breaks and hooks, each with why it works."
          />
        )
      }
    />
  );
}
