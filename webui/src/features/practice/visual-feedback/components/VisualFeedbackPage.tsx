// src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx
/**
 * Visual Feedback tool page. Upload a photo, pick what it shows, and get a rubric-based critique.
 * The photo goes to the AI model for this request only. Critiques are saved as text.
 */
"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { Camera, ScanEye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { prepareImageForUpload } from "@/features/tools/lib/prepare-image";
import { MASTER_SUBJECT_LEVELS, type MasterSubjectLevel } from "@/features/master-subject/types";
import { deleteFeedbackAction, generateFeedbackAction } from "../actions";
import { MAX_RAW_BYTES, checkImageMeta } from "../lib/image-check";
import { rubricForKind } from "../lib/rubrics";
import { makeThumbnail } from "../lib/thumbnail";
import { validateInput } from "../lib/validate";
import { FOCUS_MAX, SKILL_MAX, type FeedbackPageData, type GenerateOutcome, type VisualFeedbackEntry } from "../types";
import { FeedbackHistory } from "./FeedbackHistory";
import { FeedbackResult } from "./FeedbackResult";
import { TrendPanel } from "./TrendPanel";

const LEVEL_LABELS: Record<MasterSubjectLevel, string> = {
  beginner: "Beginner",
  some: "Some experience",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

const EXAMPLES: Record<string, string> = {
  creative: "e.g. figure drawing, watercolour landscape",
  physical: "e.g. Thai boxing stance, guitar posture",
  generic: "e.g. handwriting sample, woodwork joint",
};

interface RunPayload {
  file: File;
  skill: string;
  focus: string;
  level: MasterSubjectLevel;
  thumbnail: string;
}

export function VisualFeedbackPage({ initial }: { initial: FeedbackPageData }) {
  const rubric = rubricForKind(initial.kind);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<VisualFeedbackEntry[]>(initial.entries);
  const [current, setCurrent] = useState<{ entry: VisualFeedbackEntry; saved: boolean } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  const [skill, setSkill] = useState("");
  const [focus, setFocus] = useState("");
  const [level, setLevel] = useState<MasterSubjectLevel>(initial.defaultLevel);
  const [keepThumbnail, setKeepThumbnail] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  const tool = useToolRequest<RunPayload, GenerateOutcome>({
    run: async ({ file: upload, ...input }) => {
      const result = await generateFeedbackAction(upload, input);
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    onSuccess: (outcome) => {
      setCurrent({ entry: outcome.entry, saved: outcome.saved });
      if (outcome.saved) setEntries(outcome.entries);
    },
  });

  const pickFile = (next: File | null) => {
    setFile(next);
    setFileError(null);
    if (next && !next.type.startsWith("image/")) setFileError("Choose an image file (JPEG, PNG or WEBP).");
    else if (next && next.size > MAX_RAW_BYTES) setFileError("This photo is too large to read. Choose a smaller one.");
  };

  const run = async () => {
    setInputError(null);
    setFileError(null);
    if (!file) {
      setInputError("Choose a photo first.");
      return;
    }
    const checked = validateInput({ skill, focus, level, thumbnail: "" });
    if (!checked.ok) {
      setInputError(checked.error);
      return;
    }
    setPreparing(true);
    try {
      const prepared = await prepareImageForUpload(file);
      const problem = checkImageMeta(prepared.type, prepared.size);
      if (problem) {
        setFileError(problem);
        return;
      }
      const thumbnail = keepThumbnail ? await makeThumbnail(prepared) : "";
      tool.execute({ file: prepared, skill: checked.value.skill, focus: checked.value.focus, level, thumbnail });
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Could not read this photo.");
    } finally {
      setPreparing(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void run();
  };

  const removeEntry = (entry: VisualFeedbackEntry) => {
    setHistoryError(null);
    startDelete(async () => {
      const result = await deleteFeedbackAction(entry.id);
      if (!result.ok) {
        setHistoryError(result.error);
        return;
      }
      setEntries(result.data);
      setCurrent((open) => (open?.entry.id === entry.id ? null : open));
    });
  };

  const busy = tool.isPending || preparing;

  return (
    <ExplainerPageShell
      title="Visual Feedback"
      description="Upload a photo of a drawing, a stance or a posture and get a rubric-based critique, one concrete drill, and a plain note on what a photo cannot show."
      busy={busy}
      busyLabel={preparing ? "Preparing your photo…" : "Reading your photo and writing feedback…"}
      hasResult={Boolean(current)}
      backLabel="New photo"
      onStop={tool.cancel}
      form={
        <form onSubmit={onSubmit} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Your photo and the text below are sent to an AI model to write the critique. The app does not keep the photo. Only the
            written critique is saved{keepThumbnail ? ", with a tiny thumbnail" : ""}.
          </p>
          <FileUploadField
            label="Photo"
            htmlFor="vf_file"
            value={file}
            onChange={pickFile}
            error={fileError ?? undefined}
            hint="JPEG, PNG or WEBP. Large photos are resized before upload. Use good light and show the whole subject."
            disabled={busy}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              pickFile(event.target.files?.[0] ?? null);
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full gap-2 lg:hidden"
            disabled={busy}
            onClick={() => cameraRef.current?.click()}
          >
            <Camera className="h-4 w-4" aria-hidden />
            Take a photo with the camera
          </Button>
          <InputField
            label="What does the image show?"
            htmlFor="vf_skill"
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            placeholder={EXAMPLES[rubric.id]}
            maxLength={SKILL_MAX}
            disabled={busy}
            voice
            hint="The skill or subject, so the critique and your trend use the same name."
          />
          <TextareaField
            label="What do you want feedback on? (optional)"
            htmlFor="vf_focus"
            value={focus}
            onChange={(event) => setFocus(event.target.value)}
            placeholder="e.g. Are the shoulders too tense? Is the head too big?"
            maxLength={FOCUS_MAX}
            disabled={busy}
          />
          <div className="space-y-1.5">
            <label htmlFor="vf_level" className="text-sm font-medium">
              Your level
            </label>
            <select
              id="vf_level"
              value={level}
              onChange={(event) => setLevel(event.target.value as MasterSubjectLevel)}
              disabled={busy}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 lg:h-9"
            >
              {MASTER_SUBJECT_LEVELS.map((value) => (
                <option key={value} value={value}>
                  {LEVEL_LABELS[value]}
                </option>
              ))}
            </select>
            <p className="text-sm text-muted-foreground sm:text-xs">
              {initial.subjectName ? `Starts from your ${initial.subjectName} profile. ` : ""}Ratings are judged for this level.
            </p>
          </div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border p-3 text-sm">
            <input
              type="checkbox"
              checked={keepThumbnail}
              onChange={(event) => setKeepThumbnail(event.target.checked)}
              disabled={busy}
              className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <span>
              Keep a tiny thumbnail with the critique
              <span className="block text-xs text-muted-foreground">Off by default. The thumbnail is about 96 pixels wide and is stored in your account.</span>
            </span>
          </label>
          <section aria-label="Rubric used" className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Rubric: {rubric.title}</p>
            <p>{rubric.criteria.map((criterion) => criterion.label).join(", ")}.</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {rubric.limits.map((limit) => (
                <li key={limit}>{limit}</li>
              ))}
            </ul>
          </section>
          <FormActions
            isPending={busy}
            error={inputError ?? tool.error}
            submitLabel="Get feedback"
            submitPendingLabel={preparing ? "Preparing photo…" : "Reading photo…"}
          />
        </form>
      }
      history={
        <div className="space-y-4">
          <TrendPanel entries={entries} />
          <FeedbackHistory
            entries={entries}
            openId={current?.entry.id ?? null}
            onOpen={(entry) => setCurrent({ entry, saved: true })}
            onDelete={removeEntry}
            busy={deleting || busy}
            error={historyError}
          />
        </div>
      }
      result={
        current ? (
          <FeedbackResult
            entry={current.entry}
            saved={current.saved}
            onRegenerate={file ? () => void run() : undefined}
            disabled={busy}
          />
        ) : (
          <EmptyResult
            icon={ScanEye}
            title="No critique yet"
            description="Add a photo, say what it shows, and press Get feedback. Try: a quick figure drawing, or a photo of your guard stance from the front."
          />
        )
      }
    />
  );
}
