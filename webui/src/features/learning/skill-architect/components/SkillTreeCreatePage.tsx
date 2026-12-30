// src/features/learning/skill-architect/components/SkillTreeCreatePage.tsx
/**
 * Create page for a new skill tree. Any topic generates a fresh root-skill
 * progression tree, which is persisted server-side and then opened on its
 * detail page. The form draft is localStorage-persisted.
 */
"use client";

import { useCallback, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { ArrowLeft, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { FormSection } from "@/components/ui/form-layout";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import {
  SkillArchitectFormSchema,
  type SkillArchitectResponse,
} from "../types";
import { skillArchitectGenerateAction } from "../actions/generate";
import { saveTreeAction } from "../actions/trees";

type SkillArchitectFormValues = z.infer<typeof SkillArchitectFormSchema>;

/** A generated tree that could not be saved yet, kept so the user can retry without paying for a new generation. */
interface PendingSave {
  topic: string;
  response: SkillArchitectResponse;
  inputs: Omit<SkillArchitectFormValues, "domain_or_skill">;
}

const STORAGE_KEY = "learning.skill-architect.generate.v1";

// Shown as one-tap starting points in the aside, so a new user sees what a good topic looks like.
const EXAMPLE_TOPICS = ["Docker", "React", "Machine Learning", "Public Speaking"];

// Only the topic has to be typed; the two levels start on common answers that are easy to change.
const DEFAULTS: SkillArchitectFormValues = {
  domain_or_skill: "",
  current_proficiency: "Complete beginner",
  target_mastery_level: "Competent professional",
  learning_constraints: "",
};

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the sent-data note sits under the Generate button (not in the side panel), and the loading and saving states name the step and keep the answers on screen. Otherwise the layout follows the shared explainer form.
export function SkillTreeCreatePage() {
  const router = useRouter();

  const persisted = usePersistedForm<SkillArchitectFormValues, SkillArchitectResponse>({
    schema: SkillArchitectFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });

  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();

  // The generated tree is only discarded after a successful save. A failed save keeps it and shows an error.
  const persistTree = useCallback(
    (input: PendingSave) => {
      setSaveError(null);
      startSave(async () => {
        try {
          const tree = await saveTreeAction(input);
          setPendingSave(null);
          persisted.clearDraft();
          router.push(`/learn/skill-architect/${tree.id}`);
          router.refresh();
        } catch (err) {
          setPendingSave(input);
          setSaveError(
            err instanceof Error
              ? `Your skill tree was generated but could not be saved: ${err.message}`
              : "Your skill tree was generated but could not be saved. Try saving again."
          );
        }
      });
    },
    [persisted, router]
  );

  const handleSuccess = useCallback(
    (result: SkillArchitectResponse, values: SkillArchitectFormValues) => {
      const { domain_or_skill: topic, ...inputs } = values;
      persistTree({ topic, response: result, inputs });
    },
    [persistTree]
  );

  const tool = useToolRequest<SkillArchitectFormValues, SkillArchitectResponse>({
    run: skillArchitectGenerateAction,
    onSuccess: handleSuccess,
  });

  const handleGenerate = useCallback(
    (values: SkillArchitectFormValues) => {
      setPendingSave(null);
      setSaveError(null);
      tool.execute(values);
    },
    [tool]
  );

  const errors = persisted.form.formState.errors;
  const busy = tool.isPending || isSaving;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="space-y-1">
        <Link
          href="/learn/knowledge-map?tool=skills"
          className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:min-h-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to skill trees
        </Link>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">New skill tree</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Name what you want to get good at. You get the core skills in order, with a way
          to prove each level. Your answers are sent to an AI model to build the tree.
        </p>
      </div>

      <DraftStatus
        status={persisted.status}
        onReset={persisted.resetDraft}
        onClear={persisted.clearDraft}
        disabled={busy}
        confirmReset
      />

      {/* Desktop: the form on the left, a "what you get" aside on the right. Phone stacks them, form first. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:items-start">
      <Card>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={persisted.form.handleSubmit(handleGenerate)} className="space-y-4">
            <FormSection title="Topic">
              <InputField
                label="What do you want to get good at?"
                htmlFor="domain_or_skill"
                placeholder="e.g. Docker, React, Machine Learning, Public Speaking…"
                hint="Any skill or field, as narrow or as broad as you like."
                disabled={busy}
                {...persisted.form.register("domain_or_skill")}
                error={errors.domain_or_skill?.message}
              />
            </FormSection>
            <FormSection title="Where you are and where you want to be">
              <TextareaField
                label="Where you are now"
                htmlFor="current_proficiency"
                placeholder="Describe your current level…"
                hint="Where you are today, e.g. absolute beginner, self-taught, intermediate."
                disabled={busy}
                {...persisted.form.register("current_proficiency")}
                error={errors.current_proficiency?.message}
              />
              <InputField
                label="Where you want to be"
                htmlFor="target_mastery_level"
                placeholder="e.g. Competent Professional, Industry Expert, Master"
                disabled={busy}
                {...persisted.form.register("target_mastery_level")}
                error={errors.target_mastery_level?.message}
              />
            </FormSection>
            <OptionalFields>
              <TextareaField
                label="Limits on your learning"
                htmlFor="learning_constraints"
                placeholder="For example: 5 hours a week, no paid courses"
                hint="Optional."
                disabled={busy}
                {...persisted.form.register("learning_constraints")}
                error={errors.learning_constraints?.message}
              />
            </OptionalFields>
            <FormActions
              isPending={tool.isPending}
              disabled={isSaving}
              error={tool.error ?? saveError}
              submitLabel="Generate Skill Tree"
              submitPendingLabel="Building your skill tree…"
              note="Sent to an AI model: your topic and the answers above. The tree is AI-generated, so check anything important against a trusted source."
            />
            {tool.isPending && (
              <p role="status" className="text-sm text-muted-foreground">
                Writing the levels, root skills and proof for each level. This can take a minute. Your answers stay in the form.
              </p>
            )}
            {isSaving && !tool.isPending && (
              <p role="status" className="text-sm text-muted-foreground">
                Saving your skill tree. Your answers stay in the form until it is saved.
              </p>
            )}
            {pendingSave && !busy && (
              <Button
                type="button"
                variant="outline"
                className="h-11 sm:h-11 w-full md:h-9"
                onClick={() => persistTree(pendingSave)}
              >
                Try saving again
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      <aside className="space-y-4" aria-label="About skill trees">
        <Card>
          <CardContent className="space-y-3 p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Layers className="h-4 w-4 text-primary" aria-hidden />
              What you get
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
              <li>Levels in order, from where you are to where you want to be.</li>
              <li>Root skills in each level that you can tick off.</li>
              <li>A proof of mastery for each level, so you know when you are ready to move on.</li>
              <li>Next steps that update when you log your progress.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4 sm:p-5">
            <h2 className="text-sm font-semibold">Try an example</h2>
            <p className="text-xs text-muted-foreground">Fills in the topic. You can still change it.</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_TOPICS.map((example) => (
                <Button
                  key={example}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-11 md:h-8 max-md:h-11"
                  disabled={busy}
                  onClick={() =>
                    persisted.form.setValue("domain_or_skill", example, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                >
                  {example}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

      </aside>
      </div>
    </div>
  );
}
