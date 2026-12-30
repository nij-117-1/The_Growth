/**
 * Diagram Generator tool page. Persisted form wired to the generate Server
 * Action. Generated code feeds back into "Diagram code" (with a version history)
 * so each run changes the current diagram until the user starts a new one.
 */
"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { GitBranch, Plus } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DiagramFormSchema,
  type DiagramActionInput,
  type DiagramFormat,
  type DiagramFormValues,
  type DiagramResponse,
} from "../../types";
import { generateDiagramAction } from "../../actions/generate";
import { useDiagramHistory } from "../../lib/history";
import { DiagramResult } from "../results/DiagramResult";
import { ChangeRequest } from "../results/ChangeRequest";
import { CodeBlock } from "@/components/ui/code-block";

const STORAGE_KEY = "tools.diagram.generate.v2";

/** Hand-written sample, so a new user can see what the code looks like before generating. */
const SAMPLE_MERMAID = `flowchart TD
  A[Open the login page] --> B[Enter username and password]
  B --> C{Credentials valid?}
  C -- Yes --> D[Show the dashboard]
  C -- No --> E[Show an error]
  E --> B`;

const EXAMPLES = [
  {
    name: "Flowchart",
    instruction: "Flowchart of the login flow",
    context: "User enters credentials, the system validates them, then routes to dashboard or shows an error.",
  },
  {
    name: "Sequence",
    instruction: "Sequence diagram of an online card payment",
    context: "Customer, web shop, payment provider and bank. Include a declined card.",
  },
  {
    name: "Mind map",
    instruction: "Mind map of how to prepare for a job interview",
    context: "",
  },
];

const DEFAULTS: DiagramFormValues = {
  format: "mermaid",
  instruction: EXAMPLES[0].instruction,
  context: EXAMPLES[0].context,
  existing_mermaid: "",
  existing_drawio: "",
};

const formatLabel = (format: string) => (format === "mermaid" ? "Mermaid" : "Draw.io");
const codeField = (format: string) => (format === "drawio" ? "existing_drawio" : "existing_mermaid");

async function runDiagram(input: DiagramActionInput): Promise<DiagramResponse> {
  const done = trackSessionWork("tools.diagram");
  try {
    const response = await generateDiagramAction(input);
    if (!response.ok) throw new Error(response.error);
    return response.data;
  } finally {
    done();
  }
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: opens straight on the last diagram (no session list first),
// workspace layout with the form only at the start, a "What should change?" box under the diagram so each change is one
// sentence, the earlier versions picker kept with the code, and a sample of the code in the empty state.
export function DiagramPage() {
  const persisted = usePersistedForm<DiagramFormValues, DiagramResponse>({
    schema: DiagramFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { form, result, setResult } = persisted;
  const { versions, addVersion } = useDiagramHistory();
  const [editorVersion, setEditorVersion] = useState(0);
  const [change, setChange] = useState("");
  const reloadEditor = () => setEditorVersion((version) => version + 1);

  const tool = useToolRequest<DiagramActionInput, DiagramResponse>({
    run: runDiagram,
    onSuccess: (data, input) => {
      form.setValue(codeField(data.format), data.code, { shouldDirty: true });
      setResult(data);
      reloadEditor();
      addVersion(data.code, data.format, input.instruction);
      // Cleared only on success, so a failed request keeps the wording for a retry.
      setChange("");
    },
  });

  const errors = form.formState.errors;
  const format = useWatch({ control: form.control, name: "format" }) ?? "mermaid";
  const existingCode = useWatch({ control: form.control, name: codeField(format) }) ?? "";
  const hasDiagram = existingCode.trim().length > 0;
  const formatVersions = versions.filter((version) => version.format === format);

  // A result belongs to one format. Hide it on the other tab so the Draw.io editor
  // never opens empty next to a Mermaid result.
  const shownResult = result && result.format === format ? result : null;

  /** Shows code that did not come from a run just now: an edit or an old version. */
  const showCode = (code: string, codeFormat: string) => {
    form.setValue(codeField(codeFormat), code, { shouldDirty: true });
    setResult({ message: "", code, format: codeFormat, status: "success" });
    reloadEditor();
  };

  const handleDrawioSave = (xml: string, kind: "save" | "autosave") => {
    if (!xml.trim() || !shownResult) return;
    if (xml !== shownResult.code) {
      form.setValue("existing_drawio", xml, { shouldDirty: true });
      setResult({ ...shownResult, code: xml });
    }
    // Autosave fires on every edit. Only an explicit save becomes a history version,
    // so the 20-version list is not filled with near-identical copies.
    if (kind === "save") addVersion(xml, "drawio", "Edited by hand");
  };

  const handleRestore = (savedAt: string) => {
    const version = versions.find((entry) => entry.savedAt === savedAt);
    if (version) showCode(version.code, version.format);
  };

  const handleStartNew = () => {
    form.setValue("existing_mermaid", "", { shouldDirty: true });
    form.setValue("existing_drawio", "", { shouldDirty: true });
    tool.reset();
    setResult(null);
    setChange("");
  };

  /** Edits the shown diagram with the words in "What should change?". */
  const submitChange = () => {
    if (!shownResult || !change.trim()) return;
    tool.execute({
      ...form.getValues(),
      format: shownResult.format as DiagramFormat,
      [codeField(shownResult.format)]: shownResult.code,
      instruction: change.trim(),
      render_error: undefined,
    });
  };

  const applyExample = (example: (typeof EXAMPLES)[number]) => {
    handleStartNew();
    form.setValue("instruction", example.instruction, { shouldDirty: true, shouldValidate: true });
    form.setValue("context", example.context, { shouldDirty: true, shouldValidate: true });
  };

  const restorePicker =
    formatVersions.length > 0 ? (
      <div className="space-y-1.5">
        <Label htmlFor="restore-version" className="text-sm font-medium">
          Earlier {formatLabel(format)} versions
        </Label>
        <Select value="" onValueChange={handleRestore} disabled={tool.isPending}>
          <SelectTrigger id="restore-version" className="w-full data-[size=default]:h-11 lg:data-[size=default]:h-8">
            <SelectValue placeholder="Show an earlier diagram…" />
          </SelectTrigger>
          <SelectContent>
            {[...formatVersions].reverse().map((version) => (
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
    ) : null;

  return (
    <ExplainerPageShell
      layout="workspace"
      title="Diagram Generator"
      description="Describe a process or system in plain words and get a diagram you can edit and download."
      hasResult={Boolean(shownResult)}
      busy={tool.isPending}
      busyLabel={`Drawing your ${formatLabel(format)} diagram…`}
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
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Format</Label>
            <Tabs
              value={format}
              onValueChange={(value) => form.setValue("format", value as DiagramFormat, { shouldDirty: true })}
            >
              <TabsList aria-label="Diagram format" className="w-full group-data-horizontal/tabs:h-11 max-lg:p-0 lg:group-data-horizontal/tabs:h-8">
                <TabsTrigger value="mermaid" className="h-full flex-1" disabled={tool.isPending}>
                  Mermaid
                </TabsTrigger>
                <TabsTrigger value="drawio" className="h-full flex-1" disabled={tool.isPending}>
                  Draw.io
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <p className="text-xs text-muted-foreground">
              {format === "mermaid"
                ? "Quick text-based diagrams for docs and READMEs."
                : "Shapes you can drag around in the draw.io editor."}
            </p>
          </div>
          <TextareaField
            label={hasDiagram ? "What should change?" : "What should the diagram show?"}
            htmlFor="instruction"
            placeholder="e.g. Flowchart of the login flow"
            disabled={tool.isPending}
            {...form.register("instruction")}
            error={errors.instruction?.message}
          />
          <TextareaField
            label="Details (optional)"
            htmlFor="context"
            placeholder="Who is involved, the steps, the decisions…"
            disabled={tool.isPending}
            {...form.register("context")}
            error={errors.context?.message}
          />
          <OptionalFields label="Start from your own code">
            {/* One field at a time, keyed so it registers the right value. */}
            <TextareaField
              key={format}
              label={`${formatLabel(format)} code (optional)`}
              htmlFor={codeField(format)}
              placeholder={format === "mermaid" ? "Paste Mermaid code to change it…" : "Paste Draw.io XML to change it…"}
              className="min-h-32 font-mono"
              disabled={tool.isPending}
              {...form.register(codeField(format))}
              error={errors[codeField(format)]?.message}
              hint="Each run changes this code. New diagrams are filled in here."
            />
          </OptionalFields>
          {!shownResult && restorePicker}
          {!shownResult && (
            <details className="rounded-lg border border-border">
              <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                See what the code looks like
              </summary>
              <div className="space-y-2 border-t border-border p-3">
                <p className="text-xs text-muted-foreground">
                  A sample written by hand, not by the AI. Generated diagrams come back as code like this, which you can draw, edit and download.
                </p>
                <CodeBlock code={SAMPLE_MERMAID} language="text" filename="login.mmd" className="max-h-64 overflow-y-auto" />
              </div>
            </details>
          )}
          <p className="text-xs text-muted-foreground">
            AI-generated. Your instruction, details and diagram code are sent to the AI model.
          </p>
          {(hasDiagram || result) && (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full gap-2 sm:h-11 lg:h-9"
              onClick={handleStartNew}
              disabled={tool.isPending}
            >
              <Plus className="h-4 w-4" aria-hidden />
              Start a new diagram
            </Button>
          )}
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel={hasDiagram ? "Update diagram" : "Generate diagram"}
            submitPendingLabel="Drawing…"
          />
        </form>
      }
      result={
        shownResult ? (
          <DiagramResult
            result={shownResult}
            busy={tool.isPending}
            editorVersion={editorVersion}
            earlier={restorePicker}
            composer={
              <ChangeRequest
                value={change}
                onChange={setChange}
                onSubmit={submitChange}
                busy={tool.isPending}
                error={tool.error}
              />
            }
            onEdit={(code) => showCode(code, shownResult.format)}
            onDrawioSave={handleDrawioSave}
            onFix={(error) =>
              tool.execute({
                ...form.getValues(),
                [codeField(format)]: shownResult.code,
                render_error: error.slice(0, 2000),
              })
            }
          />
        ) : (
          <EmptyResult
            icon={GitBranch}
            title="No diagram yet"
            description={'Say what to draw, for example "Flowchart of the login flow", and generate. Or pick an example.'}
          />
        )
      }
    />
  );
}
