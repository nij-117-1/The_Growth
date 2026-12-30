// src/features/practice/observation-trainer/components/pages/ObservationTrainerPage.tsx
/**
 * Observation Trainer page. The image stays large beside the work (above it on phones). A round is: look,
 * note (with scan lenses), score, then a second look for what was missed. Two modes:
 * - Score my report: look (optionally timed), write what you noticed, get a score and the details you missed.
 * - Coach chat: chat with a coach that hints as you go, then ask for a score from the whole conversation.
 */
"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: notes are written through "scan lens" buttons,
// round settings are folded into one row, and missed details stay covered until the learner looks again.

import { useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";
import { unwrapAction } from "@/lib/action-result";
import { startCoachAction } from "../../actions/coach";
import { trainObservationAction } from "../../actions/train";
import { imageToDataUrl } from "../../lib/image";
import type { PickedImage } from "../../lib/load-image";
import { TrainFormSchema, type ImageSearchResult, type SecondLookMark, type TrainFormValues, type TrainResponse } from "../../types";
import { Choices } from "../Choices";
import { addLensLine, addRound, readNotes, type Lens } from "../../lib/training";
import { CoachPanel, type CoachSession } from "../CoachPanel";
import { ImageLightbox } from "../ImageLightbox";
import { ImagePicker } from "../ImagePicker";
import { LensBar } from "../LensBar";
import { ImageStage } from "../ImageStage";
import { ObservationTrainerResult } from "../results/ObservationTrainerResult";

const STORAGE_KEY = "practice.observation-trainer.form.v1";

type Mode = "score" | "coach";

const MODES = [
  { value: "score", label: "Score my report" },
  { value: "coach", label: "Coach chat" },
] as const;

const LOOK_TIMES = [
  { value: 0, label: "Keep visible" },
  { value: 15, label: "15s" },
  { value: 30, label: "30s" },
  { value: 60, label: "60s" },
];

const SCENARIOS = [
  "Everyday awareness",
  "Crime scene investigation",
  "Safety inspection",
  "Art appreciation",
  "Medical imaging",
].map((name) => ({ value: name, label: name }));

const DEFAULTS: TrainFormValues = {
  training_scenario: "Everyday awareness",
  user_observations: "",
  context_category: "",
  training_focus: "",
  reveal_hidden: true,
  look_seconds: 0,
};

/**
 * Below lg the image stays beside the notes: pinned above them in portrait, next to them in landscape.
 * It is not pinned (and keeps its full size) while a timed look is counting down.
 */
const PINNED_IMAGE =
  "max-lg:[&:has(img):not(:has([role=timer]))]:sticky max-lg:top-[var(--sticky-top,var(--navbar-height,4rem))] max-lg:z-20 max-lg:self-start max-lg:bg-background max-lg:py-2 max-lg:portrait:[&:has(img):not(:has([role=timer]))_img]:max-h-[28dvh]";

interface ScoreInput {
  values: TrainFormValues;
  image: string;
  /** A re-score of the same report replaces the last history entry instead of adding one. */
  rescore?: boolean;
}

export function ObservationTrainerPage() {
  const sessions = useSessions();
  const persisted = usePersistedForm<TrainFormValues, TrainResponse>({
    schema: TrainFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { control, setValue, register, getValues, formState, handleSubmit, setError } = persisted.form;
  const [scenario, lookSeconds, revealHidden, observations, focus] = useWatch({
    control,
    name: ["training_scenario", "look_seconds", "reveal_hidden", "user_observations", "training_focus"],
  });
  const [mode, setMode] = useState<Mode>("score");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [imageSource, setImageSource] = useState<ImageSearchResult | null>(null);
  const [coachSession, setCoachSession] = useState<CoachSession | null>(null);
  /** True while writing a new or edited report, even though an earlier result exists. */
  const [composing, setComposing] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  /** The picture behind the latest score, so a second go at it is not counted as a new round. */
  const scoredImage = useRef<string | null>(null);
  const workRef = useRef<HTMLDivElement>(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const tool = useToolRequest<ScoreInput, TrainResponse>({
    run: async ({ values, image }) =>
      unwrapAction(
        await trainObservationAction({
          image,
          user_observations: values.user_observations.trim(),
          training_scenario: values.training_scenario.trim(),
          reveal_hidden: values.reveal_hidden,
          context_category: values.context_category.trim() || undefined,
          training_focus: values.training_focus.trim() || undefined,
        }),
      ),
    onSuccess: (next, input) => {
      const samePicture = scoredImage.current === input.image;
      scoredImage.current = input.image;
      persisted.setResult((previous) => addRound(previous, next, { rescore: input.rescore, samePicture }));
      setComposing(false);
    },
  });

  const startCoach = useToolRequest<ScoreInput, CoachSession>({
    run: async ({ values, image }) => {
      const training_scenario = values.training_scenario.trim();
      const focus = values.training_focus.trim();
      const context = values.context_category.trim();
      const { ground_truth } = unwrapAction(
        await startCoachAction({
          image,
          training_scenario,
          context_category: context || undefined,
          training_focus: focus || undefined,
        }),
      );
      return {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        imageSrc: image,
        groundTruth: ground_truth,
        scenario: training_scenario,
        focus,
        context,
      };
    },
    onSuccess: (session) => {
      // A new chat replaces the previous chat's score, so that score is no longer shown under it.
      tool.reset();
      setCoachSession(session);
    },
  });

  const errors = formState.errors;
  const busy = tool.isPending || startCoach.isPending;
  const result = persisted.result;
  const coaching = mode === "coach" && coachSession !== null;
  const showResult = mode === "score" && result !== null && !composing && !tool.isPending;
  const tip = result?.hidden_details?.training_tip;
  const notes = readNotes(observations);
  const setupError = Boolean(errors.training_scenario || errors.context_category || errors.training_focus);

  // Phones: the work column is below the image, so bring the status or the new result into view.
  useEffect(() => {
    if ((busy || showResult) && file && window.matchMedia("(max-width: 1023.98px)").matches) {
      workRef.current?.scrollIntoView({ block: "start" });
    }
  }, [busy, showResult, file]);

  /** Stops waiting for any run in flight, so a late reply cannot land on a different image or draft. */
  const dropInFlight = () => {
    tool.cancel();
    startCoach.cancel();
  };

  const changeImage = (next: File | null, source: ImageSearchResult | null = null) => {
    dropInFlight();
    setFile(next);
    setImageSource(source);
    setFileError(null);
  };

  const prepareImage = async (picked: File) => {
    try {
      return await imageToDataUrl(picked);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Could not read the selected image.");
      return null;
    }
  };

  const submit = handleSubmit(async (values) => {
    setStopped(false);
    if (!file) {
      setFileError("Choose an image to observe first.");
      return;
    }
    if (mode === "score" && !values.user_observations) {
      setError("user_observations", { message: "Write at least one thing you noticed." }, { shouldFocus: true });
      return;
    }
    setFileError(null);
    const image = await prepareImage(file);
    if (!image) return;
    if (mode === "coach") startCoach.execute({ values, image });
    else tool.execute({ values, image });
  });

  /** Scores the whole coach conversation, using the session's own scenario and image. */
  const scoreCoachChat = (chat: string) => {
    if (!coachSession) return;
    tool.execute({
      values: {
        ...getValues(),
        training_scenario: coachSession.scenario,
        training_focus: coachSession.focus,
        context_category: coachSession.context,
        user_observations: chat.slice(0, 5000),
      },
      image: coachSession.imageSrc,
    });
  };

  /** Scores the current image and report again. Only offered while the image is loaded. */
  const rescore = async () => {
    if (!file || !getValues("user_observations").trim()) return;
    const image = await prepareImage(file);
    if (image) tool.execute({ values: getValues(), image, rescore: true });
  };

  const nextImage = () => {
    changeImage(null);
    setValue("user_observations", "", { shouldDirty: true });
    tool.reset();
    setComposing(true);
  };

  const pickLens = (lens: Lens) => {
    const next = addLensLine(getValues("user_observations"), lens);
    setValue("user_observations", next.text, { shouldDirty: true });
    const field = document.getElementById("obs_observations") as HTMLTextAreaElement | null;
    // After React has written the new value, put the cursor at the end of the lens line.
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(next.cursor, next.cursor);
    });
  };

  const markDetail = (index: number, mark: SecondLookMark) => {
    persisted.setResult((previous) => previous && { ...previous, second_look: { ...previous.second_look, [index]: mark } });
  };

  const focusOn = (category: string) => {
    setValue("training_focus", category, { shouldDirty: true });
    nextImage();
  };

  const reset = () => {
    dropInFlight();
    tool.reset();
    persisted.resetDraft();
    changeImage(null);
    setCoachSession(null);
    setComposing(false);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Observation Trainer</h1>
        <p className={cn("max-w-2xl text-sm text-muted-foreground", (previewUrl || coaching) && "max-sm:hidden")}>
          Train your eye: look at a picture, write what you noticed, then see what you missed.
        </p>
      </header>
      <DraftStatus status={persisted.status} onReset={reset} onClear={reset} confirmReset disabled={busy} />

      {sessions?.offline ? (
        <p role="status" className="rounded-md border border-border bg-muted px-3 py-2 text-sm">
          Can&apos;t reach the server, so this work is saved on this device only.
        </p>
      ) : null}

      <div className="grid gap-6 max-lg:portrait:block max-lg:portrait:space-y-3 max-lg:landscape:sm:grid-cols-2 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div
          className={cn(
            "min-w-0 space-y-2 lg:sticky lg:top-[var(--sticky-top,calc(var(--navbar-height,4rem)_+_1.5rem))] lg:self-start",
            (previewUrl || coaching) && PINNED_IMAGE
          )}
        >
          {coaching ? (
            <ImageLightbox src={coachSession.imageSrc} alt="Image being coached" />
          ) : previewUrl ? (
            <>
              <ImageStage
                key={`${previewUrl}:${mode}:${lookSeconds}`}
                src={previewUrl}
                lookSeconds={mode === "score" && !showResult ? lookSeconds : 0}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 max-lg:flex-nowrap">
                <p className="min-w-0 text-xs text-muted-foreground">
                  {imageSource ? (
                    <>
                      Openverse · {imageSource.license}
                      {imageSource.creator ? ` · by ${imageSource.creator}` : ""} ·{" "}
                      <a
                        href={imageSource.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center underline underline-offset-2 sm:min-h-8"
                      >
                        source
                      </a>
                    </>
                  ) : (
                    <span className="break-all max-lg:line-clamp-2">{file?.name}</span>
                  )}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 shrink-0 sm:min-h-8"
                  disabled={busy}
                  onClick={() => (showResult ? nextImage() : changeImage(null))}
                >
                  Change image
                </Button>
              </div>
            </>
          ) : (
            <ImagePicker
              disabled={busy}
              error={fileError ?? undefined}
              onUpload={(next) => changeImage(next)}
              onPick={({ file: picked, source }: PickedImage) => changeImage(picked, source)}
            />
          )}
        </div>

        <div
          ref={workRef}
          className="min-w-0 scroll-mt-20 space-y-4 max-lg:portrait:scroll-mt-[calc(var(--navbar-height,4rem)+28dvh+5rem)] max-lg:portrait:[&_textarea]:scroll-mt-[calc(var(--navbar-height,4rem)+28dvh+6.5rem)]"
        >
          <div className="max-sm:[&_button]:flex-1">
            <Choices
              label="Training mode"
              options={MODES}
              value={mode}
              disabled={busy}
              onChange={(next: Mode) => {
                setMode(next);
                setStopped(false);
              }}
            />
          </div>

          {busy ? (
            <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium">
              <Loader2 className="h-4 w-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />
              <span className="min-w-0 flex-1">
                {startCoach.isPending ? "The coach is studying the image…" : "Studying the image and scoring your report…"}
              </span>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 sm:min-h-8"
                onClick={() => {
                  dropInFlight();
                  setStopped(true);
                }}
              >
                Stop waiting
              </Button>
            </div>
          ) : stopped ? (
            <p role="status" className="text-sm text-muted-foreground">
              Stopped. Your report is kept, so you can run it again.
            </p>
          ) : null}

          {coaching ? (
            <>
              <CoachPanel
                key={coachSession.id}
                session={coachSession}
                onScore={scoreCoachChat}
                scoring={tool.isPending}
                onClear={() => {
                  setCoachSession(null);
                  tool.reset();
                }}
              />
              {tool.error ? (
                <p role="alert" className="text-sm text-destructive sm:text-xs">
                  {tool.error}
                </p>
              ) : null}
              {tool.data && result ? <ObservationTrainerResult result={result} onMark={markDetail} /> : null}
            </>
          ) : showResult ? (
            <div className="flex flex-col gap-4">
              {/* Phones: the next step stays within thumb reach while the report is read. */}
              <div className="flex flex-wrap gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:order-last max-md:bg-background/95 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:[&>button]:flex-1">
                <Button type="button" className="min-h-11 gap-2 sm:min-h-9" onClick={nextImage}>
                  Next image
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
                <Button type="button" variant="outline" className="min-h-11 sm:min-h-9" onClick={() => setComposing(true)}>
                  Edit my report
                </Button>
              </div>
              {tool.error ? (
                <p role="alert" className="text-sm text-destructive sm:text-xs">
                  {tool.error}
                </p>
              ) : null}
              <ObservationTrainerResult
                result={result}
                onRegenerate={file ? rescore : undefined}
                regenerating={busy}
                onMark={markDetail}
                onFocus={focusOn}
              />
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              {result && mode === "score" && !busy ? (
                <Button type="button" variant="link" className="h-auto min-h-11 px-0 sm:min-h-8" onClick={() => setComposing(false)}>
                  Back to last result ({result.evaluation.score}/10)
                </Button>
              ) : null}
              {tip && mode === "score" ? (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                  <p className="text-sm font-semibold">Focus for this round</p>
                  <p className="text-sm text-muted-foreground">{tip}</p>
                </div>
              ) : null}

              {mode === "score" ? (
                <>
                  <div className="space-y-2 max-sm:[&_button]:flex-auto max-sm:[&_button]:px-2">
                    <p className="text-sm font-medium">Look time</p>
                    <Choices
                      label="Look time"
                      options={LOOK_TIMES}
                      value={lookSeconds}
                      disabled={busy}
                      onChange={(next: number) => setValue("look_seconds", next, { shouldDirty: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <TextareaField
                      label="What did you notice?"
                      htmlFor="obs_observations"
                      placeholder="One note per line. Start with the whole scene, then look closer."
                      rows={6}
                      disabled={busy}
                      {...register("user_observations")}
                      error={observations.trim() ? undefined : errors.user_observations?.message}
                    />
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {notes.notes} {notes.notes === 1 ? "note" : "notes"} · {notes.covered.length} of 6 lenses used
                    </p>
                    <LensBar covered={notes.covered} disabled={busy} onPick={pickLens} />
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Send what you see a bit at a time. The coach gives hints without giving the answers away.
                </p>
              )}

              <details
                className="rounded-lg border border-border px-3"
                open={setupOpen || setupError}
                onToggle={(event) => setSetupOpen(event.currentTarget.open)}
              >
                <summary className="min-h-11 cursor-pointer rounded py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Training for: {scenario.trim() || "not set"}
                  {focus.trim() ? ` · Focus: ${focus.trim()}` : ""}
                  <span className="ml-2 font-normal text-muted-foreground underline underline-offset-2">Change</span>
                </summary>
                <div className="space-y-4 pb-3">
                  <Choices
                    label="Common training scenarios"
                    options={SCENARIOS}
                    value={scenario}
                    disabled={busy}
                    onChange={(next: string) => setValue("training_scenario", next, { shouldDirty: true, shouldValidate: true })}
                  />
                  <InputField
                    label="Or type your own"
                    htmlFor="obs_scenario"
                    disabled={busy}
                    {...register("training_scenario")}
                    error={errors.training_scenario?.message}
                  />
                  <InputField
                    label="Focus on (optional)"
                    htmlFor="obs_focus"
                    placeholder="e.g. body language, lighting, text"
                    disabled={busy}
                    {...register("training_focus")}
                    error={errors.training_focus?.message}
                  />
                  <InputField
                    label="Kind of image (optional)"
                    htmlFor="obs_category"
                    placeholder="e.g. portrait, x-ray, landscape"
                    disabled={busy}
                    {...register("context_category")}
                    error={errors.context_category?.message}
                  />
                  {mode === "score" ? (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="obs_reveal"
                        checked={revealHidden}
                        disabled={busy}
                        onCheckedChange={(checked) => setValue("reveal_hidden", checked === true, { shouldDirty: true })}
                      />
                      {/* The whole label row is the tap target, not the 16 px box. */}
                      <Label htmlFor="obs_reveal" className="flex min-h-11 flex-1 items-center text-sm font-medium">
                        Show me the details I missed
                      </Label>
                    </div>
                  ) : null}
                </div>
              </details>

              <FormActions
                isPending={busy}
                error={(previewUrl ? fileError : fileError && "Choose an image to observe first.") || (mode === "coach" ? startCoach.error : tool.error)}
                submitLabel={mode === "coach" ? "Start coaching chat" : "Score my report"}
                submitPendingLabel={mode === "coach" ? "Looking at the image…" : "Scoring…"}
                note={
                  mode === "coach"
                    ? "The image and your chat messages are sent to your AI model."
                    : "The image and your report are sent to your AI model. The score is AI-generated."
                }
              />
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
