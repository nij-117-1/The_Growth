// src/features/learning/guides/components/pages/ProjectBlueprintPage.tsx
/**
 * Project Blueprint tool page. Prefilled, localStorage-persisted form wired to
 * the project-blueprint Server Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { DraftingCompass } from "lucide-react";
import { titleKey } from "@/features/learning/projects/lib/title";
import type { ProjectRecommendation } from "@/features/learning/projects/types";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField } from "@/features/learning/explainer/components/fields";
import { ProjectBlueprintFormSchema, type ProjectArchitectResponse } from "../../types";
import { unwrapResult } from "../../lib/result";
import { projectBlueprintAction } from "../../actions/project-blueprint";
import { ProjectBlueprintResult } from "../results/ProjectBlueprintResult";

type ProjectBlueprintFormValues = z.infer<typeof ProjectBlueprintFormSchema>;

const run = async (values: ProjectBlueprintFormValues) => unwrapResult(await projectBlueprintAction(values));

const STORAGE_KEY = "learning.guides.project-blueprint.v1";

const DEFAULTS: ProjectBlueprintFormValues = {
  master_topic: "",
  subtopic_focus: "",
  target_mastery: "",
  preferred_industry: "",
};

export function ProjectBlueprintPage({
  savedKeys,
  saving,
  onSave,
}: {
  /** Title keys already in My Projects. */
  savedKeys: ReadonlySet<string>;
  saving: boolean;
  onSave: (project: ProjectRecommendation) => void;
}) {
  const persisted = usePersistedForm<
    ProjectBlueprintFormValues,
    ProjectArchitectResponse
  >({
    schema: ProjectBlueprintFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<ProjectBlueprintFormValues, ProjectArchitectResponse>({
    run: run,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Project Blueprint"
      description="One detailed spec for one skill: the problem, what to build, stretch goals and how to prove it works. Want several ideas to choose from? Use the Generate tab."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      busy={tool.isPending}
      onStop={tool.cancel}
      busyLabel="Architecting your project…"
      hasResult={Boolean(result)}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <InputField
            label="Master Topic"
            htmlFor="master_topic"
            placeholder="e.g. Full-stack web development"
            disabled={tool.isPending}
            {...persisted.form.register("master_topic")}
            error={errors.master_topic?.message}
          />
          <InputField
            label="Subtopic Focus"
            htmlFor="subtopic_focus"
            placeholder="e.g. Realtime dashboards"
            disabled={tool.isPending}
            {...persisted.form.register("subtopic_focus")}
            error={errors.subtopic_focus?.message}
          />
          <InputField
            label="Target Mastery"
            htmlFor="target_mastery"
            placeholder="e.g. Expert-level troubleshooting"
            disabled={tool.isPending}
            {...persisted.form.register("target_mastery")}
            error={errors.target_mastery?.message}
          />
          <OptionalFields>
            <InputField
              label="Preferred Industry (optional)"
              htmlFor="preferred_industry"
              placeholder="e.g. Healthcare"
              disabled={tool.isPending}
              {...persisted.form.register("preferred_industry")}
              error={errors.preferred_industry?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            note="Your entries are sent to an AI model."
            submitLabel="Generate Blueprint"
            submitPendingLabel="Architecting your project…"
          />
        </form>
      }
      result={
        result ? (
          <ProjectBlueprintResult
            result={result}
            saved={savedKeys.has(titleKey(result.project_name))}
            saving={saving}
            onSave={() =>
              onSave({
                title: result.project_name,
                description: [result.industry_context, result.problem_statement, result.validation_criteria && `Done when: ${result.validation_criteria}`]
                  .filter(Boolean)
                  .join("\n\n"),
                key_concepts: [],
                prerequisites: [],
                deliverables: result.technical_requirements,
                stretch_goals: result.stretch_goals,
              })
            }
            busy={tool.isPending}
            onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
          />
        ) : (
          <EmptyResult
            icon={DraftingCompass}
            title="No blueprint yet"
            description='Try "Full-stack web development", focus "Realtime dashboards", mastery "Can debug it in production".'
          />
        )
      }
    />
  );
}
