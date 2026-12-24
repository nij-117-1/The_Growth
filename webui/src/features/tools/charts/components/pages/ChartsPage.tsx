/**
 * Chart.js Generator tool page. Persisted form wired to the generate Server
 * Action. Generated code feeds back into "Chart code" (with a version history)
 * so each run changes the current chart until the user starts a new one.
 */
"use client";

import { BarChart3, Plus } from "lucide-react";
import { useWatch } from "react-hook-form";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChartsFormSchema, type ChartResponse, type ChartsActionInput, type ChartsFormValues } from "../../types";
import { generateChartAction } from "../../actions/generate";
import { useChartHistory } from "../../lib/history";
import { ChartsResult } from "../results/ChartsResult";

const STORAGE_KEY = "tools.charts.generate.v1";

const EXAMPLES = [
  {
    name: "Bar",
    data_input: "Month, Sales\nJan, 12\nFeb, 19\nMar, 3",
    custom_instructions: "Bar chart of monthly sales, blue bars with rounded corners.",
  },
  {
    name: "Line",
    data_input: "Week, Visitors, Sign-ups\n1, 420, 31\n2, 510, 40\n3, 480, 52\n4, 640, 61",
    custom_instructions: "Line chart with two smooth lines and a legend.",
  },
  {
    name: "Doughnut",
    data_input: "Rent 1200, Food 450, Travel 180, Savings 600",
    custom_instructions: "Doughnut chart of my monthly budget with percentages in the labels.",
  },
];

const DEFAULTS: ChartsFormValues = {
  data_input: EXAMPLES[0].data_input,
  custom_instructions: EXAMPLES[0].custom_instructions,
  previous_code: "",
};

async function runChart(input: ChartsActionInput): Promise<ChartResponse> {
  const done = trackSessionWork("tools.charts");
  try {
    const response = await generateChartAction(input);
    if (!response.ok) throw new Error(response.error);
    return response.data;
  } finally {
    done();
  }
}

export function ChartsPage() {
  const persisted = usePersistedForm<ChartsFormValues, ChartResponse>({
    schema: ChartsFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { form, result, setResult } = persisted;
  const { versions, addVersion } = useChartHistory();

  const tool = useToolRequest<ChartsActionInput, ChartResponse>({
    run: runChart,
    onSuccess: (data, input) => {
      form.setValue("previous_code", data.chart_div_code, { shouldDirty: true });
      setResult(data);
      addVersion(data.chart_div_code, input.custom_instructions);
    },
  });

  const errors = form.formState.errors;
  const previousCode = useWatch({ control: form.control, name: "previous_code" }) ?? "";
  const hasChart = previousCode.trim().length > 0;

  /** Shows code that did not come from a run just now: an edit or an old version. */
  const showCode = (code: string) => {
    form.setValue("previous_code", code, { shouldDirty: true });
    setResult({ answer_message: "", chart_div_code: code, status: "success" });
  };

  const handleRestore = (savedAt: string) => {
    const version = versions.find((entry) => entry.savedAt === savedAt);
    if (version) showCode(version.code);
  };

  const handleStartNew = () => {
    form.setValue("previous_code", "", { shouldDirty: true });
    tool.reset();
    setResult(null);
  };

  const applyExample = (example: (typeof EXAMPLES)[number]) => {
    handleStartNew();
    form.setValue("data_input", example.data_input, { shouldDirty: true, shouldValidate: true });
    form.setValue("custom_instructions", example.custom_instructions, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <ExplainerPageShell
      title="Chart.js Generator"
      description="Turn your numbers into a chart you can download or paste into a web page."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Plotting your chart…"
      onStop={tool.cancel}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={form.handleSubmit(tool.execute)} className="space-y-4">
          <div role="group" aria-label="Load an example" className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Examples:</span>
            {EXAMPLES.map((example) => (
              <Button
                key={example.name}
                type="button"
                variant="outline"
                size="sm"
                className="h-11 min-w-11 lg:h-8 lg:min-w-0"
                onClick={() => applyExample(example)}
                disabled={tool.isPending}
              >
                {example.name}
              </Button>
            ))}
          </div>
          <TextareaField
            label="Your data"
            htmlFor="data_input"
            placeholder="Paste CSV, JSON, or plain text such as: Jan 12, Feb 19, Mar 3"
            className="min-h-32"
            disabled={tool.isPending}
            {...form.register("data_input")}
            error={errors.data_input?.message}
          />
          <TextareaField
            label={hasChart ? "What should change?" : "What chart do you want?"}
            htmlFor="custom_instructions"
            placeholder="Chart type, colors, labels, theme…"
            disabled={tool.isPending}
            {...form.register("custom_instructions")}
            error={errors.custom_instructions?.message}
          />
          <OptionalFields label="Start from your own code">
            <TextareaField
              label="Chart code (optional)"
              htmlFor="previous_code"
              placeholder="Paste Chart.js code to change it…"
              className="min-h-32 font-mono"
              disabled={tool.isPending}
              {...form.register("previous_code")}
              error={errors.previous_code?.message}
              hint="Each run changes this code. New charts are filled in here."
            />
          </OptionalFields>
          {versions.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="restore-version" className="text-sm font-medium">
                Earlier versions
              </Label>
              <Select value="" onValueChange={handleRestore} disabled={tool.isPending}>
                <SelectTrigger id="restore-version" className="w-full data-[size=default]:h-11 lg:data-[size=default]:h-8">
                  <SelectValue placeholder="Show an earlier chart…" />
                </SelectTrigger>
                <SelectContent>
                  {[...versions].reverse().map((version) => (
                    <SelectItem key={version.savedAt} value={version.savedAt}>
                      {new Date(version.savedAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {version.label ? ` · ${version.label.slice(0, 40)}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            AI-generated. Your data, instructions and chart code are sent to the AI model. The preview
            downloads Chart.js from a public CDN.
          </p>
          {(hasChart || result) && (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full gap-2 sm:h-11 lg:h-9"
              onClick={handleStartNew}
              disabled={tool.isPending}
            >
              <Plus className="h-4 w-4" aria-hidden />
              Start a new chart
            </Button>
          )}
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel={hasChart ? "Update chart" : "Generate chart"}
            submitPendingLabel="Plotting…"
          />
        </form>
      }
      result={
        result ? (
          <ChartsResult
            result={result}
            busy={tool.isPending}
            onEdit={showCode}
            onFix={(error) =>
              tool.execute({ ...form.getValues(), previous_code: result.chart_div_code, render_error: error.slice(0, 2000) })
            }
          />
        ) : (
          <EmptyResult
            icon={BarChart3}
            title="No chart yet"
            description={'Paste data such as "Jan 12, Feb 19, Mar 3", say "bar chart, blue bars", and generate. Or pick an example.'}
          />
        )
      }
    />
  );
}
