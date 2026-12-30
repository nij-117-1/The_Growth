// src/features/learning/projects/components/ProjectGeneratorPanel.tsx
/**
 * Generator form and results for the "Generate new project" page. The form has
 * an optional custom-instructions box. Results appear below it, unsaved until
 * the user presses Save. Ideas and rejections are kept across reloads.
 *
 * - Generate projects: starts a new list. Asks first if unsaved ideas would be replaced.
 * - Generate more: asks again, excluding every title on screen.
 * - Regenerate: replaces the newest list, excluding everything on screen.
 * - Not for me: removes an idea and tells the model why on the next request.
 */
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Hammer, Plus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingState } from "@/features/common/components/states";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormSection } from "@/components/ui/form-layout";
import {
  InputField,
  SelectField,
  SliderField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { unwrapResult } from "@/features/learning/guides/lib/result";
import { projectGenerateAction } from "../actions/generate";
import { saveProjectsAction } from "../actions/saved";
import { projectDifficultyOptions, projectSizeOptions } from "../lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { titleKey } from "../lib/title";
import { EMPTY_SESSION, feedbackNotes, type GenerateSession, type RejectedIdea } from "../lib/session";
import {
  MAX_EXCLUDED_TITLES,
  ProjectRecommenderFormSchema,
  type ProjectRecommenderFormValues,
  type ProjectRecommendation,
} from "../types";
import { ProjectRecommenderResult } from "./results/ProjectRecommenderResult";
import type { Run } from "./SavedProjectCard";
import { ErrorNote } from "./ErrorNote";

// v2: the stored result is now a GenerateSession. Older v1 records are never read.
const STORAGE_KEY = "learning.projects.generate.v2";

/** True only when a stored value has the session shape. Anything else is ignored. */
function isGenerateSession(value: unknown): value is GenerateSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<GenerateSession>;
  return (
    Array.isArray(candidate.batches) &&
    candidate.batches.every((batch) => batch && Array.isArray(batch.projects)) &&
    Array.isArray(candidate.rejected)
  );
}

const DEFAULTS: ProjectRecommenderFormValues = {
  topic: "",
  project_size: RANDOM_CHOICE,
  difficulty_level: "intermediate",
  num_recommendations: 3,
  custom_instructions: "",
};

type Mode = "fresh" | "more" | "regenerate";

/** Titles in order, without repeats (by title key). */
function uniqueTitles(titles: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const title of titles) {
    const key = titleKey(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(title.trim());
  }
  return out;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Topics to tap on the empty results panel, so the first run is one tap away. */
const EXAMPLE_TOPICS = ["Python web scraping", "React habit tracker", "SQL sales dashboard"] as const;

export function ProjectGeneratorPanel({
  savedKeys,
  run,
  saving,
}: {
  savedKeys: ReadonlySet<string>;
  run: Run;
  saving: boolean;
}) {
  const persisted = usePersistedForm<ProjectRecommenderFormValues, GenerateSession>({
    schema: ProjectRecommenderFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session: GenerateSession = isGenerateSession(persisted.result) ? persisted.result : EMPTY_SESSION;
  // Async callbacks read the latest session through this ref, not a stale closure.
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const [error, setError] = useState<string | null>(null);
  /** `saved` adds a link to My Projects, the next step after saving. */
  const [notice, setNotice] = useState<{ text: string; saved: boolean } | null>(null);
  const [pendingFresh, setPendingFresh] = useState<ProjectRecommenderFormValues | null>(null);
  const [generating, startGenerate] = useTransition();
  const scrollPending = useRef(false);

  const errors = persisted.form.formState.errors;
  const batches = session.batches;
  const projects: ProjectRecommendation[] = batches.flatMap((batch) => batch.projects);
  const latest = batches[batches.length - 1];
  const unsaved = projects.filter((project) => !savedKeys.has(titleKey(project.title)));

  // On a phone the form sits above the results. Bring the new results into view.
  useEffect(() => {
    if (!scrollPending.current || batches.length === 0) return;
    scrollPending.current = false;
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("generated-projects")?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }, [batches]);

  /** Titles of the ideas on screen only. Saved titles are not sent: they can be very long. */
  function excludeTitles(): string[] {
    return uniqueTitles(projects.map((project) => project.title)).slice(0, MAX_EXCLUDED_TITLES);
  }

  function generate(mode: Mode, values: ProjectRecommenderFormValues) {
    const current = sessionRef.current;
    const exclude_titles = excludeTitles();
    const feedback = feedbackNotes(current.rejected);
    setError(null);
    setNotice(null);
    startGenerate(async () => {
      try {
        const result = unwrapResult(await projectGenerateAction({ ...values, exclude_titles, feedback_notes: feedback }));
        const batchesNow = sessionRef.current.batches;
        const nextBatches =
          mode === "fresh"
            ? [result]
            : mode === "more"
              ? [...batchesNow, result]
              : [...batchesNow.slice(0, -1), result];
        scrollPending.current = true;
        persisted.setResult({ ...sessionRef.current, batches: nextBatches });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not generate projects. Please try again.");
      }
    });
  }

  function submitFresh(values: ProjectRecommenderFormValues) {
    if (unsaved.length > 0) {
      setPendingFresh(values);
      return;
    }
    generate("fresh", values);
  }

  /** Removes an idea from the screen and remembers why, so the next request avoids it. */
  function rejectIdea(project: ProjectRecommendation, reason: string) {
    const key = titleKey(project.title);
    const nextBatches = batches
      .map((batch) => ({ ...batch, projects: batch.projects.filter((p) => titleKey(p.title) !== key) }))
      .filter((batch) => batch.projects.length > 0 || batch.advice);
    const rejected: RejectedIdea[] = [...session.rejected, { title: project.title.trim(), reason }];
    persisted.setResult({ ...session, batches: nextBatches, rejected });
  }

  function saveProjects(list: ProjectRecommendation[]) {
    const added = list.filter((project) => !savedKeys.has(titleKey(project.title))).length;
    const skipped = list.length - added;
    setNotice(null);
    run(
      () => saveProjectsAction({ projects: list }),
      () => {
        if (added === 0) {
          setNotice({ text: "Those ideas are already in your saved list.", saved: false });
        } else {
          setNotice({
            text: `Saved ${plural(added, "project")}.${skipped > 0 ? ` ${plural(skipped, "idea")} already in your list ${skipped === 1 ? "was" : "were"} skipped.` : ""}`,
            saved: true,
          });
        }
      },
    );
  }

  const busy = generating || saving;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4 lg:sticky lg:top-[var(--sticky-top,calc(var(--navbar-height,4rem)_+_1.5rem))] lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:p-1">
        <form
          onSubmit={(event) => void persisted.form.handleSubmit(submitFresh)(event)}
          className="space-y-4"
        >
          <FormSection title="The project" description="What to build and how big it should be.">
            <InputField
              label="Topic / Technology"
              htmlFor="topic"
              placeholder="e.g. Python web scraping"
              disabled={generating}
              {...persisted.form.register("topic")}
              error={errors.topic?.message}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Project Size"
                name="project_size"
                htmlFor="project_size"
                control={persisted.form.control}
                options={projectSizeOptions}
                disabled={generating}
                error={errors.project_size?.message}
              />
              <SelectField
                label="Difficulty Level"
                name="difficulty_level"
                htmlFor="difficulty_level"
                control={persisted.form.control}
                options={projectDifficultyOptions}
                disabled={generating}
                error={errors.difficulty_level?.message}
              />
            </div>
            <SliderField
              label="Number of Projects"
              name="num_recommendations"
              htmlFor="num_recommendations"
              control={persisted.form.control}
              min={1}
              max={10}
              formatValue={(value) => `${value} project${value === 1 ? "" : "s"}`}
              disabled={generating}
            />
          </FormSection>
          <OptionalFields>
            <TextareaField
              label="Custom instructions (optional)"
              htmlFor="custom_instructions"
              placeholder='e.g. "Use only the standard library" or "Focus on testing and CI"'
              hint="Extra rules for the model. Up to 1000 characters."
              rows={3}
              disabled={generating}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>
          <p className="text-xs text-muted-foreground">
            Sent to the AI model: your topic and options, your custom instructions, the titles of the ideas on
            screen, and your &quot;Not for me&quot; reasons. Saved projects are not sent.
          </p>
          <ErrorNote error={error} />
          <FormActions
            isPending={generating}
            submitLabel={batches.length > 0 ? "Start a new list" : "Generate projects"}
            submitPendingLabel="Finding projects…"
          />
          {batches.length > 0 && (
            <a
              href="#generated-projects"
              className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            >
              See the ideas below
            </a>
          )}
        </form>
      </div>

      <section aria-label="Generator results" className="min-w-0 space-y-4">
        {notice && (
          <p role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
            <span className="min-w-0 break-words">{notice.text}</span>
            {notice.saved && (
              <Link
                href="/work/projects"
                className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                View in My Projects
              </Link>
            )}
          </p>
        )}
        {batches.length === 0 ? (
          generating ? (
            <LoadingState label="Finding projects that fit your topic. This can take a minute." />
          ) : (
            <EmptyState
              icon={Hammer}
              title="No ideas yet"
              action={
                <>
                  <span className="w-full text-xs">Try one of these topics:</span>
                  {EXAMPLE_TOPICS.map((topic) => (
                    <Button
                      key={topic}
                      type="button"
                      variant="outline"
                      className="h-11 sm:h-9"
                      disabled={generating}
                      onClick={() => persisted.form.setValue("topic", topic, { shouldDirty: true, shouldValidate: true })}
                    >
                      {topic}
                    </Button>
                  ))}
                </>
              }
            >
              <p>
                Type a topic in the form, or tap one below, then press Generate. Pick what you like and save it. Saved
                ideas stay under My Projects.
              </p>
            </EmptyState>
          )
        ) : (
          <>
            {generating && <LoadingState label="Finding new projects that avoid the ones on screen." />}
            <ProjectRecommenderResult
              projects={projects}
              advice={latest?.advice}
              savedKeys={savedKeys}
              onSave={(project) => saveProjects([project])}
              saving={saving}
              busy={generating}
              repeatsRemoved={latest?.repeats_removed}
              onRegenerate={() => persisted.form.handleSubmit((values) => generate("regenerate", values))()}
              onReject={rejectIdea}
              extraActions={
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 sm:h-11 gap-2 max-md:flex-1 md:h-8"
                    disabled={busy}
                    onClick={() => persisted.form.handleSubmit((values) => generate("more", values))()}
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                    Generate more
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 sm:h-11 gap-2 max-md:flex-1 md:h-8"
                    disabled={busy || unsaved.length === 0}
                    onClick={() => saveProjects(unsaved)}
                  >
                    <Save className="h-4 w-4" aria-hidden />
                    {unsaved.length === 0 ? "All saved" : `Save all (${unsaved.length})`}
                  </Button>
                </>
              }
            />
          </>
        )}
      </section>

      <Dialog open={pendingFresh !== null} onOpenChange={(open) => !open && setPendingFresh(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace unsaved ideas?</DialogTitle>
            <DialogDescription>
              {plural(unsaved.length, "idea")} {unsaved.length === 1 ? "is" : "are"} not saved yet. Starting a new
              list removes {unsaved.length === 1 ? "it" : "them"}. Save any you want to keep first.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9">
                Keep them
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              className="h-11 sm:h-11 md:h-9"
              onClick={() => {
                const values = pendingFresh;
                setPendingFresh(null);
                if (values) generate("fresh", values);
              }}
            >
              Replace them
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
