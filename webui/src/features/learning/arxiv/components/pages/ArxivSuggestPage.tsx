// src/features/learning/arxiv/components/pages/ArxivSuggestPage.tsx
/**
 * arXiv suggestions page. The user describes an interest and picks a sort order. The
 * Server Action searches arXiv and returns papers, ranked by the model when it can.
 */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "Continue reading" list of the user's
// saved paper chats (with question counts) sits above the search, so returning to a paper is one tap;
// the empty results state uses EmptyState with real examples instead of a plain card.
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { useWatch } from "react-hook-form";
import { BookOpen } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { InputField } from "@/features/learning/explainer/components/fields";
import { EmptyState } from "@/features/common/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listReadingAction, suggestPapersAction } from "../../actions/arxiv";
import { parseArxivId } from "../../lib/arxiv-id";
import type { ReadingItem } from "../../lib/reading-list";
import { SORT_OPTIONS, SuggestFormSchema, type SuggestFormValues, type SuggestResponse } from "../../types";
import { ReadingList } from "../ReadingList";
import { ArxivSuggestResult } from "../results/ArxivSuggestResult";

type SuggestFormInput = z.infer<typeof SuggestFormSchema>;

const STORAGE_KEY = "learning.arxiv.suggest.v1";

const DEFAULTS: SuggestFormInput = { interest: "", sort: "relevance" };

const EXAMPLES = ["Retrieval-augmented generation", "Protein structure prediction", "Quantum error correction", "Diffusion models"];

async function runSuggest(values: SuggestFormValues): Promise<SuggestResponse> {
  const outcome = await suggestPapersAction(values);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.data;
}

/** Skips the search for someone who already has a paper in mind. */
function OpenPaperForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const open = (event: FormEvent) => {
    event.preventDefault();
    const id = parseArxivId(value);
    if (!id) {
      setError("Paste an arXiv id (like 1706.03762) or an arxiv.org link.");
      return;
    }
    router.push(`/learn/arxiv/paper/${id}`);
  };

  return (
    <form onSubmit={open} noValidate className="space-y-1.5 rounded-lg border border-border bg-card p-3">
      <label htmlFor="paper-ref" className="text-sm font-medium">
        Already have a paper?
      </label>
      <div className="flex gap-2">
        <Input
          id="paper-ref"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(null);
          }}
          placeholder="arXiv link or id"
          maxLength={300}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "paper-ref-error" : undefined}
          className="h-11 lg:h-9"
        />
        <Button type="submit" variant="outline" className="h-11 sm:h-11 md:h-8 lg:h-9">
          Open
        </Button>
      </div>
      {error && (
        <p id="paper-ref-error" role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

export function ArxivSuggestPage() {
  const persisted = usePersistedForm<SuggestFormInput, SuggestResponse>({
    schema: SuggestFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { setResult } = persisted;
  const onSuccess = useCallback((next: SuggestResponse) => setResult(next), [setResult]);
  const tool = useToolRequest<SuggestFormValues, SuggestResponse>({ run: runSuggest, onSuccess });

  const errors = persisted.form.formState.errors;
  const sort = useWatch({ control: persisted.form.control, name: "sort" });
  const result = persisted.result;
  const submit = persisted.form.handleSubmit((values) => tool.execute(values));

  const [reading, setReading] = useState<ReadingItem[]>([]);
  useEffect(() => {
    let active = true;
    listReadingAction().then((outcome) => {
      if (active && outcome.ok) setReading(outcome.data);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <ExplainerPageShell
      title="arXiv Papers"
      hideHeading
      description="Go from a topic to the research papers worth your time, then read one and ask it questions."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Searching arXiv… this can take a moment."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      history={
        <div className="space-y-4">
          {/* Desktop shows the list beside the empty results instead, so it is not below the fold. */}
          <ReadingList items={reading} className={result ? undefined : "lg:hidden"} />
          <OpenPaperForm />
        </div>
      }
      form={
        <form onSubmit={submit} className="space-y-4">
          <InputField
            label="Interest"
            htmlFor="interest"
            placeholder="e.g. Retrieval-augmented generation"
            hint="A few specific words work best"
            disabled={tool.isPending}
            {...persisted.form.register("interest")}
            error={errors.interest?.message}
          />
          <div className="flex flex-wrap gap-2" aria-label="Example interests">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                disabled={tool.isPending}
                onClick={() => persisted.form.setValue("interest", example, { shouldDirty: true, shouldValidate: true })}
                className="min-h-11 rounded-full border border-border bg-card px-3 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <p id="sort-label" className="text-sm font-medium">
              Order
            </p>
            <div className="grid gap-2 sm:grid-cols-2" role="group" aria-labelledby="sort-label">
              {SORT_OPTIONS.map((option) => {
                const selected = option.value === sort;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    disabled={tool.isPending}
                    onClick={() => persisted.form.setValue("sort", option.value, { shouldDirty: true })}
                    className={`min-h-11 rounded-md border p-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
                      selected ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-accent"
                    }`}
                  >
                    <span className="block font-medium">{option.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Suggest papers"
            submitPendingLabel="Searching arXiv…"
            note="Sends your interest to arXiv search. The titles and abstracts it returns are then sent to the AI model for your account to rank. Nothing else is sent."
          />
        </form>
      }
      result={
        result ? (
          <ArxivSuggestResult result={result} />
        ) : (
          <div className="space-y-4">
            <ReadingList items={reading} className="max-lg:hidden" />
            <EmptyState icon={BookOpen} title="No papers yet" className="py-10">
              Type an interest on the left, for example “Diffusion models”, then choose Suggest papers. You get a short
              AI note on why each paper may be worth reading, a link to arXiv, and a reader with chat.
            </EmptyState>
          </div>
        )
      }
    />
  );
}
