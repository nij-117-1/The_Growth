// src/features/practice/joke-coach/components/modes/CrowdMode.tsx
/**
 * Crowd simulation mode: predict how an audience will react to a joke.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Users } from "lucide-react";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { simulateCrowdAction } from "../../actions";
import {
  CrowdSimulationFormSchema,
  type CrowdSimulationFormValues,
  type CrowdSimulationResponse,
} from "../../types";
import { audienceOptions, venueTypeOptions } from "../../lib/options";
import { AiLabel } from "../AiNotice";
import { ModeLayout } from "../ModeLayout";
import { humanize } from "../../lib/labels";

const STORAGE_KEY = "practice.joke-coach.crowd.v1";

const DEFAULTS: CrowdSimulationFormValues = {
  joke: "Why do programmers prefer dark mode? Because light attracts bugs.",
  venue_type: "random",
  audience_demographic: "random",
};

export function CrowdMode() {
  const persisted = usePersistedForm<CrowdSimulationFormValues, CrowdSimulationResponse>({
    schema: CrowdSimulationFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<CrowdSimulationFormValues, CrowdSimulationResponse>({
    run: simulateCrowdAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  const probability = result ? Math.round(result.laugh_probability * 100) : 0;

  return (
    <ModeLayout
      status={persisted.status}
      onReset={persisted.resetDraft}
      onClear={persisted.clearDraft}
      disabled={tool.isPending}
      onCancel={tool.cancel}
      announce={tool.data ? "Crowd Sim ready." : ""}
      resultVersion={tool.data}
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <TextareaField
            label="The Joke"
            htmlFor="crowd_joke"
            placeholder="Paste the joke you're planning to tell."
            disabled={tool.isPending}
            {...persisted.form.register("joke")}
            error={errors.joke?.message}
          />
          <CustomSelectField
            label="Venue Type"
            name="venue_type"
            htmlFor="crowd_venue"
            control={persisted.form.control}
            options={venueTypeOptions}
            disabled={tool.isPending}
            error={errors.venue_type?.message}
            placeholder="Choose a venue"
            customPlaceholder="e.g. rooftop bar, podcast taping"
          />
          <CustomSelectField
            label="Audience Demographic"
            name="audience_demographic"
            htmlFor="crowd_demographic"
            control={persisted.form.control}
            options={audienceOptions}
            disabled={tool.isPending}
            error={errors.audience_demographic?.message}
            placeholder="Choose an audience"
            customPlaceholder="e.g. mixed tech crowd, late 20s to 40s"
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Simulate the crowd"
            submitPendingLabel="Predicting the reaction…"
          />
        </form>
      }
      result={
        result ? (
          <Card>
            <CardContent className="space-y-5 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">Predicted response</p>
                  <p className="text-xl font-semibold">{humanize(result.predicted_response)}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold tabular-nums">{probability}%</p>
                  <p className="text-xs text-muted-foreground">laugh probability</p>
                </div>
              </div>
              <div
                role="meter"
                aria-label="Laugh probability"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={probability}
                aria-valuetext={`${probability}% laugh probability`}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none"
                  style={{ width: `${probability}%` }}
                />
              </div>
              <div>
                <p className="mb-1 text-sm text-muted-foreground">Best delivery style</p>
                <p className="text-sm font-medium">{result.best_delivery_style}</p>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Potential risks</p>
                <ul className="list-inside list-disc space-y-0.5 text-sm text-muted-foreground">
                  {result.potential_risks.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              {result.alternative_punchline && (
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Backup punchline</p>
                  <p className="mt-1 text-sm">{result.alternative_punchline}</p>
                </div>
              )}
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <MarkdownContent content={result.crowd_work_opportunity} className="text-sm" enableMath={false} />
              </div>
              <AiLabel />
              <ResultActions
                getText={() =>
                  [
                    `Predicted response: ${result.predicted_response} (${probability}% laugh probability)`,
                    `Best delivery style: ${result.best_delivery_style}`,
                    "Potential risks:",
                    ...result.potential_risks.map((item) => `- ${item}`),
                    ...(result.alternative_punchline ? [`Backup punchline: ${result.alternative_punchline}`] : []),
                    `Crowd work: ${result.crowd_work_opportunity}`,
                  ].join("\n")
                }
                filename="crowd-simulation"
                onRegenerate={() => {
                  void persisted.form.handleSubmit(tool.execute)();
                }}
                disabled={tool.isPending}
              />
            </CardContent>
          </Card>
        ) : (
          <EmptyResult
            icon={Users}
            title="No Crowd Sim yet"
            description="Paste your joke and pick a venue to predict the reaction."
          />
        )
      }
    />
  );
}
