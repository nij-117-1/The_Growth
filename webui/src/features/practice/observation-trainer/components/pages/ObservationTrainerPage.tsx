// src/features/practice/observation-trainer/components/pages/ObservationTrainerPage.tsx
/**
 * Observation Trainer page. Two modes share one image step:
 * - Score my report: write your observations once and get a scored evaluation plus the details you missed.
 * - Coach chat: chat with a coach that hints as you go, then ask for a score from the whole conversation.
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { cn } from "@/lib/utils";
import { startCoachAction } from "../../actions/coach";
import { trainObservationAction } from "../../actions/train";
import {
  TrainFormSchema,
  type ImageSearchResult,
  type TrainFormValues,
  type TrainResponse,
} from "../../types";
import { CoachPanel, type CoachSession } from "../CoachPanel";
import { ImageLightbox } from "../ImageLightbox";
import { ImageSearchPanel } from "../ImageSearchPanel";
import { ObservationTrainerResult } from "../results/ObservationTrainerResult";

const STORAGE_KEY = "practice.observation-trainer.form.v1";

type Mode = "score" | "coach";

const MODE_OPTIONS: { value: Mode; label: string; hint: string }[] = [
  {
    value: "score",
    label: "Score my report",
    hint: "Write what you observed once and get a scored result with the details you missed.",
  },
  {
    value: "coach",
    label: "Coach chat",
    hint: "Chat with a coach. Send observations as you go, get hints, then ask for a score.",
  },
];

const DEFAULTS: TrainFormValues = {
  training_scenario: "Crime scene investigation",
  user_observations: "",
  context_category: "",
  training_focus: "",
  reveal_hidden: true,
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

export function ObservationTrainerPage() {
  const persisted = usePersistedForm<TrainFormValues, TrainResponse>({
    schema: TrainFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const [mode, setMode] = useState<Mode>("score");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [imageSource, setImageSource] = useState<ImageSearchResult | null>(null);
  const [coachSession, setCoachSession] = useState<CoachSession | null>(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const tool = useToolRequest<{ values: TrainFormValues; image: string }, TrainResponse>({
    run: async ({ values, image }) => {
      const payload = {
        image,
        user_observations: values.user_observations.trim(),
        training_scenario: values.training_scenario.trim(),
        reveal_hidden: values.reveal_hidden,
        context_category: values.context_category.trim() || undefined,
        training_focus: values.training_focus.trim() || undefined,
      };
      return trainObservationAction(payload);
    },
    onSuccess: persisted.setResult,
  });

  const startCoach = useToolRequest<{ values: TrainFormValues; image: string }, CoachSession>({
    run: async ({ values, image }) => {
      const scenario = values.training_scenario.trim();
      const focus = values.training_focus.trim();
      const context = values.context_category.trim();
      const { ground_truth } = await startCoachAction({
        image,
        training_scenario: scenario,
        context_category: context || undefined,
        training_focus: focus || undefined,
      });
      return {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        imageSrc: image,
        groundTruth: ground_truth,
        scenario,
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

  const errors = persisted.form.formState.errors;
  const busy = tool.isPending || startCoach.isPending;
  /** Busy state of the current mode, including scoring a coach chat. The status bar and Stop follow this. */
  const modeBusy = mode === "coach" ? startCoach.isPending || tool.isPending : tool.isPending;
  const result = tool.data ?? persisted.result;

  /** Stops waiting for any run in flight, so a late reply cannot land on a different image or draft. */
  const dropInFlight = () => {
    tool.cancel();
    startCoach.cancel();
  };

  /** Scores the whole coach conversation, using the session's own scenario and image. */
  const scoreCoachChat = (observations: string) => {
    if (!coachSession) return;
    const values: TrainFormValues = {
      ...persisted.form.getValues(),
      training_scenario: coachSession.scenario,
      training_focus: coachSession.focus,
      context_category: coachSession.context,
      user_observations: observations,
    };
    tool.execute({ values, image: coachSession.imageSrc });
  };

  /** Scores the current image and inputs again. Only offered when the image is still loaded in this session. */
  const regenerate = async () => {
    if (!file) return;
    const values = persisted.form.getValues();
    if (!values.user_observations.trim()) return;
    const image = await fileToDataUrl(file);
    tool.execute({ values, image });
  };

  const reset = () => {
    dropInFlight();
    tool.reset();
    persisted.resetDraft();
    setFile(null);
    setFileError(null);
    setImageSource(null);
    setCoachSession(null);
  };

  return (
    <ExplainerPageShell
      title="Observation Trainer"
      description="Upload an image or search the web for one. Report what you notice, or chat with a coach who helps you look closer — and get scored on accuracy and relevance."
      hasResult={mode === "coach" ? coachSession !== null : Boolean(result)}
      busy={modeBusy}
      busyLabel={
        mode === "coach"
          ? startCoach.isPending
            ? "Describing the image…"
            : "Scoring your coach chat…"
          : "Describing the image, then scoring your observations…"
      }
      onStop={dropInFlight}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={reset}
          onClear={reset}
          confirmReset
          disabled={busy}
        />
      }
      form={
        <form
          onSubmit={persisted.form.handleSubmit(async (values) => {
            if (!file) {
              setFileError("Choose an image to observe.");
              return;
            }
            setFileError(null);
            const image = await fileToDataUrl(file);
            if (mode === "coach") {
              startCoach.execute({ values, image });
              return;
            }
            if (!values.user_observations) {
              persisted.form.setError("user_observations", { message: "Describe what you observed in the image." });
              return;
            }
            tool.execute({ values, image });
          })}
          className="space-y-4"
        >
          <div role="group" aria-label="Training mode" className="grid grid-cols-2 gap-2 rounded-lg border border-border p-1">
            {MODE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={mode === option.value}
                disabled={busy}
                onClick={() => setMode(option.value)}
                className={cn(
                  "min-h-11 rounded-md px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 sm:min-h-9",
                  mode === option.value
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground sm:text-xs">{MODE_OPTIONS.find((option) => option.value === mode)?.hint}</p>

          <FileUploadField
            label="Image to Observe"
            htmlFor="obs_image"
            value={file}
            onChange={(next) => {
              dropInFlight();
              setFile(next);
              setImageSource(null);
              if (next) setFileError(null);
            }}
            error={fileError ?? undefined}
            hint="PNG, JPG, or WEBP — a photograph, diagram, or scan."
            disabled={busy}
          />
          {previewUrl ? <ImageLightbox src={previewUrl} alt="Image to observe" /> : null}
          {imageSource ? (
            <p className="text-sm text-muted-foreground sm:text-xs">
              Image from Openverse · {imageSource.license}
              {imageSource.creator ? ` · by ${imageSource.creator}` : ""} ·{" "}
              <a
                href={imageSource.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center underline underline-offset-2 sm:min-h-8"
              >
                view source
              </a>
            </p>
          ) : null}
          <details className="group rounded-lg border border-border p-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center rounded text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Or search the web for an image
            </summary>
            <div className="mt-3">
              <ImageSearchPanel
                disabled={busy}
                onPick={({ file: picked, source }) => {
                  dropInFlight();
                  setFile(picked);
                  setImageSource(source);
                  setFileError(null);
                }}
              />
            </div>
          </details>

          <InputField
            label="Training Scenario"
            htmlFor="obs_scenario"
            placeholder="e.g. Crime scene investigation"
            disabled={busy}
            {...persisted.form.register("training_scenario")}
            error={errors.training_scenario?.message}
          />
          {mode === "score" ? (
            <TextareaField
              label="What did you observe?"
              htmlFor="obs_observations"
              placeholder="Describe every detail you noticed in the image."
              disabled={busy}
              {...persisted.form.register("user_observations")}
              error={errors.user_observations?.message}
            />
          ) : null}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Context Category (optional)"
              htmlFor="obs_category"
              placeholder="e.g. portrait, x-ray, landscape"
              disabled={busy}
              {...persisted.form.register("context_category")}
              error={errors.context_category?.message}
            />
            <InputField
              label="Training Focus (optional)"
              htmlFor="obs_focus"
              placeholder="e.g. body language, lighting, text"
              disabled={busy}
              {...persisted.form.register("training_focus")}
              error={errors.training_focus?.message}
            />
          </div>
          {mode === "score" ? (
            <div className="flex items-center gap-2">
              <Checkbox
                id="obs_reveal"
                checked={persisted.form.watch("reveal_hidden")}
                disabled={busy}
                className="scroll-mb-[var(--form-bar-clearance,6rem)]"
                onCheckedChange={(checked) =>
                  persisted.form.setValue("reveal_hidden", checked === true, { shouldDirty: true })
                }
              />
              {/* The whole label row is the tap target, not the 16 px box. */}
              <Label htmlFor="obs_reveal" className="flex min-h-11 flex-1 items-center text-sm font-medium">
                Reveal details I missed
              </Label>
            </div>
          ) : null}
          <FormActions
            isPending={busy}
            error={mode === "coach" ? startCoach.error : tool.error}
            submitLabel={mode === "coach" ? "Start coaching chat" : "Score my report"}
            submitPendingLabel={mode === "coach" ? "Looking at the image…" : "Analyzing the image…"}
            note={
              mode === "coach"
                ? "Sends the image to your AI model to describe it. Each message you send in the chat goes to the model too."
                : "Sends the image and your observations to your AI model. The score and feedback are AI-generated."
            }
          />
        </form>
      }
      result={
        mode === "coach" ? (
          coachSession ? (
            <div className="space-y-6">
              <CoachPanel
                key={coachSession.id}
                session={coachSession}
                onScore={scoreCoachChat}
                scoring={tool.isPending}
                onClear={() => setCoachSession(null)}
              />
              {tool.error ? (
                <p role="alert" className="text-sm text-destructive sm:text-xs">
                  {tool.error}
                </p>
              ) : null}
              {tool.data ? <ObservationTrainerResult result={tool.data} /> : null}
            </div>
          ) : (
            <EmptyResult
              icon={Eye}
              title="No coaching chat yet"
              description="Choose an image, then start a coaching chat. The coach looks at the image and replies to each of your observations."
            />
          )
        ) : result ? (
          <ObservationTrainerResult
            result={result}
            onRegenerate={file ? regenerate : undefined}
            regenerating={busy}
          />
        ) : (
          <EmptyResult
            icon={Eye}
            title="No training yet"
            description="Upload an image, describe what you see, and the trainer will score your observation skills. Example: start with the overall scene, then list small details such as signs, faces, or objects in the background."
          />
        )
      }
    />
  );
}
