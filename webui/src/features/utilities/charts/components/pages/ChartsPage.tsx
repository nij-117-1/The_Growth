/**
 * Chart.js Generator tool page. Persisted form. "Draw chart" builds the chart in
 * the browser from the pasted numbers (no model call). "Generate with AI" is an
 * optional second step that changes the current code from a description. Each
 * result becomes the current chart and a version in the history.
 */
"use client";

import { useState } from "react";
import { BarChart3, Loader2, Plus, Wand2 } from "lucide-react";
import { useWatch } from "react-hook-form";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { EmptyState } from "@/features/common/components/states";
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
import {
  CHART_TYPES,
  ChartsFormSchema,
  type ChartResponse,
  type ChartType,
  type ChartsActionInput,
  type ChartsFormValues,
} from "../../types";
import { generateChartAction } from "../../actions/generate";
import { useChartHistory } from "../../lib/history";
import { buildChartCode, CHART_TYPE_LABEL, describeChart, parseChartData } from "../../lib/draw";
import { ChartsResult } from "../results/ChartsResult";

const STORAGE_KEY = "tools.charts.generate.v1";

const EXAMPLE_INPUT_PREVIEW = "Month, Sales\nJan, 12\nFeb, 19\nMar, 3";

const EXAMPLES: { name: string; chart_type: ChartType; data_input: string; custom_instructions: string }[] = [
  {
    name: "Bar",
    chart_type: "bar",
    data_input: "Month, Sales\nJan, 12\nFeb, 19\nMar, 3",
    custom_instructions: "Bar chart of monthly sales, blue bars with rounded corners.",
  },
  {
    name: "Line",
    chart_type: "line",
    data_input: "Week, Visitors, Sign-ups\n1, 420, 31\n2, 510, 40\n3, 480, 52\n4, 640, 61",
    custom_instructions: "Line chart with two smooth lines and a legend.",
  },
  {
    name: "Doughnut",
    chart_type: "doughnut",
    data_input: "Rent 1200, Food 450, Travel 180, Savings 600",
    custom_instructions: "Doughnut chart of my monthly budget with percentages in the labels.",
  },
];

const DEFAULTS: ChartsFormValues = {
  data_input: EXAMPLES[0].data_input,
  chart_type: "bar",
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

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the main action draws the chart in the browser from the numbers (no AI, nothing sent), AI is an optional second step for changes, chart type is a picker that the examples also set, and the result shows a source line and the phone switches to it after each draw.
export function ChartsPage() {
  const persisted = usePersistedForm<ChartsFormValues, ChartResponse>({
    schema: ChartsFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { form, result, setResult } = persisted;
  const { versions, addVersion } = useChartHistory();
  const [drawError, setDrawError] = useState<string | null>(null);
  const [drawCount, setDrawCount] = useState(0);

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
  const chartType = useWatch({ control: form.control, name: "chart_type" }) ?? "bar";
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
    setDrawError(null);
  };

  /** Builds the chart from the pasted numbers in the browser. Nothing is sent. */
  const handleDraw = () => {
    const parsed = parseChartData(form.getValues("data_input"));
    if (!parsed.ok) {
      setDrawError(parsed.error);
      return;
    }
    setDrawError(null);
    const type = form.getValues("chart_type");
    // Keep the chart the user had before this one, so a redraw is not a loss.
    if (hasChart) addVersion(previousCode, "Before drawing from data");
    const code = buildChartCode(type, parsed.data);
    form.setValue("previous_code", code, { shouldDirty: true });
    setResult({ answer_message: describeChart(type, parsed.data), chart_div_code: code, status: "success", source: "local" });
    addVersion(code, `${CHART_TYPE_LABEL[type]} from your data`);
    setDrawCount((count) => count + 1);
  };

  const applyExample = (example: (typeof EXAMPLES)[number]) => {
    handleStartNew();
    form.setValue("chart_type", example.chart_type, { shouldDirty: true });
    form.setValue("data_input", example.data_input, { shouldDirty: true, shouldValidate: true });
    form.setValue("custom_instructions", example.custom_instructions, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <ExplainerPageShell
      title="Chart.js Generator"
      description="Turn your numbers into a chart you can download or paste into a web page."
      hasResult={Boolean(result)}
      showResultKey={drawCount}
      backLabel="Edit data"
      resultLabel="View chart"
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
        <form onSubmit={form.handleSubmit(tool.execute)} className="space-y-5">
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
            placeholder="Paste a table with headings in the first row, or lines such as Jan 12, Feb 19, Mar 3"
            className="min-h-32"
            disabled={tool.isPending}
            hint="Comma or tab separated. The first column is the label."
            {...form.register("data_input")}
            error={errors.data_input?.message}
          />

          <div className="space-y-1.5">
            <span id="chart-type-label" className="block text-sm font-medium">
              Chart type
            </span>
            <div role="group" aria-labelledby="chart-type-label" className="grid grid-cols-3 gap-2">
              {CHART_TYPES.map((type) => (
                <Button
                  key={type}
                  type="button"
                  variant={chartType === type ? "default" : "outline"}
                  aria-pressed={chartType === type}
                  className="h-11 lg:h-9"
                  onClick={() => form.setValue("chart_type", type, { shouldDirty: true })}
                  disabled={tool.isPending}
                >
                  {CHART_TYPE_LABEL[type]}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              size="lg"
              className="h-12 w-full gap-2 text-base lg:h-10 lg:text-sm"
              onClick={handleDraw}
              disabled={tool.isPending}
            >
              <BarChart3 className="h-4 w-4" aria-hidden />
              {hasChart ? "Draw from data" : "Draw chart"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Drawn in your browser. Nothing is sent to an AI model.
              {hasChart ? " This replaces the chart shown now; it stays in Earlier versions." : ""}
            </p>
            {drawError && (
              <p role="alert" className="text-sm text-destructive">
                {drawError}
              </p>
            )}
          </div>

          <section aria-labelledby="ai-heading" className="space-y-3 border-t border-border/70 pt-4">
            <div>
              <h2 id="ai-heading" className="text-sm font-semibold">
                Ask AI (optional)
              </h2>
              <p className="text-xs text-muted-foreground">
                Describe a new chart, or what should change in the current one.
              </p>
            </div>
            <TextareaField
              label={hasChart ? "What should change?" : "What chart do you want?"}
              htmlFor="custom_instructions"
              placeholder="Chart type, colors, labels, theme…"
              disabled={tool.isPending}
              {...form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
            {tool.error && (
              <p role="alert" className="text-sm text-destructive">
                {tool.error}
              </p>
            )}
            <Button type="submit" variant="outline" className="h-11 w-full gap-2 lg:h-9" disabled={tool.isPending}>
              {tool.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                  Plotting…
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" aria-hidden />
                  {hasChart ? "Update chart with AI" : "Generate with AI"}
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground">
              AI-generated. Sends your data, this description and the chart code to the AI model. The preview
              loads Chart.js from a public CDN.
            </p>
          </section>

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
          <EmptyState icon={BarChart3} title="No chart yet">
            <div className="space-y-2">
              <p>Paste your numbers, pick a type, and press Draw chart. Your chart appears here. For example:</p>
              <pre className="mx-auto inline-block rounded-md bg-muted px-3 py-2 text-left font-mono text-xs text-foreground">
                {EXAMPLE_INPUT_PREVIEW}
              </pre>
            </div>
          </EmptyState>
        )
      }
    />
  );
}
