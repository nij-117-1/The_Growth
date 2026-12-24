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
import { ArrowLeft } from "lucide-react";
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
}

const STORAGE_KEY = "learning.skill-architect.generate.v1";

const DEFAULTS: SkillArchitectFormValues = {
  domain_or_skill: "System Design and Software Architecture",
  current_proficiency: "Junior Developer with 1 year of experience",
  target_mastery_level: "Staff Engineer / Principal Architect",
  learning_constraints: "I only have 5 hours a week to study.",
};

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
          router.push(`/learning/skill-architect/${tree.id}`);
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
    (result: SkillArchitectResponse) => {
      const topic = persisted.form.getValues("domain_or_skill");
      persistTree({ topic, response: result });
    },
    [persisted, persistTree]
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
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-1">
        <Link
          href="/learning/knowledge-map?tool=skills"
          className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to skill trees
        </Link>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Create a new skill tree</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Enter any topic — a fresh root-skill progression tree will be generated
          for it. Your answers below are sent to an AI model to build the tree.
        </p>
      </div>

      <DraftStatus
        status={persisted.status}
        onReset={persisted.resetDraft}
        onClear={persisted.clearDraft}
        disabled={busy}
        confirmReset
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={persisted.form.handleSubmit(handleGenerate)} className="space-y-4">
            <FormSection title="Topic">
              <InputField
                label="Topic / Domain to deconstruct"
                htmlFor="domain_or_skill"
                placeholder="e.g. Docker, React, Machine Learning, Public Speaking…"
                hint="Enter any topic — a new skill tree will be generated for it."
                disabled={busy}
                {...persisted.form.register("domain_or_skill")}
                error={errors.domain_or_skill?.message}
              />
            </FormSection>
            <FormSection title="Where you are and where you want to be">
              <TextareaField
                label="Current Proficiency"
                htmlFor="current_proficiency"
                placeholder="Describe your current level…"
                hint="Where you are today, e.g. absolute beginner, self-taught, intermediate."
                disabled={busy}
                {...persisted.form.register("current_proficiency")}
                error={errors.current_proficiency?.message}
              />
              <InputField
                label="Target Mastery Level"
                htmlFor="target_mastery_level"
                placeholder="e.g. Competent Professional, Industry Expert, Master"
                disabled={busy}
                {...persisted.form.register("target_mastery_level")}
                error={errors.target_mastery_level?.message}
              />
            </FormSection>
            <OptionalFields>
              <TextareaField
                label="Learning Constraints"
                htmlFor="learning_constraints"
                placeholder="Optional — time, resources, or preferred learning style…"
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
              submitPendingLabel="Deconstructing skills…"
            />
            {pendingSave && !busy && (
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full sm:h-9"
                onClick={() => persistTree(pendingSave)}
              >
                Try saving again
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
