// src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx
/**
 * Visual Feedback tool page. Add a photo, say what it shows, and get the fixes to make next.
 * The photo goes to the AI model for this request only. Critiques are saved as text, and a new
 * attempt at the same skill checks the earlier fixes.
 *
 * Adopted design (design-lab, 2026-12-30). Differs on purpose: the page starts with your skills
 * (latest rating, change, one-tap retake) so the loop of fix, drill, retake is visible; last time's
 * fixes appear under the skill name when it matches; the empty result shows a labelled example.
 * Kept: one primary button ("Get feedback"), the form order, and the AI notes under the button.
 */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ScanEye } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { EmptyState } from "@/features/common/components/states";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { prepareImageForUpload } from "@/features/tools/lib/prepare-image";
import { MASTER_SUBJECT_LEVELS, type MasterSubjectLevel } from "@/features/master-subject/types";
import { deleteFeedbackAction, generateFeedbackAction } from "../actions";
import { MAX_RAW_BYTES, checkImageMeta } from "../lib/image-check";
import { RUBRIC_CHOICES, rubricById, rubricForKind } from "../lib/rubrics";
import { previousAttempt } from "../lib/stats";
import { makeThumbnail } from "../lib/thumbnail";
import { validateInput } from "../lib/validate";
import {
  FOCUS_MAX,
  SKILL_MAX,
  type FeedbackPageData,
  type GenerateOutcome,
  type RubricId,
  type VisualFeedbackEntry,
} from "../types";
import { FeedbackHistory } from "./FeedbackHistory";
import { FeedbackResult } from "./FeedbackResult";
import { SkillLoop } from "./SkillLoop";
import { TrendPanel } from "./TrendPanel";

const LEVEL_LABELS: Record<MasterSubjectLevel, string> = {
  beginner: "Beginner",
  some: "Some experience",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

interface RunPayload {
  file: File;
  skill: string;
  focus: string;
  level: MasterSubjectLevel;
  rubric: RubricId;
  thumbnail: string;
}

interface OpenCritique {
  entry: VisualFeedbackEntry;
  saved: boolean;
  /** True for the run just made: only that one can be regenerated. */
  fresh: boolean;
}

export function VisualFeedbackPage({ initial }: { initial: FeedbackPageData }) {
  const [entries, setEntries] = useState<VisualFeedbackEntry[]>(initial.entries);
  const [current, setCurrent] = useState<OpenCritique | null>(null);
  const [lastRun, setLastRun] = useState<RunPayload | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [skillError, setSkillError] = useState<string | null>(null);
  const [skill, setSkill] = useState("");
  const [focus, setFocus] = useState("");
  const [level, setLevel] = useState<MasterSubjectLevel>(initial.defaultLevel);
  const [rubricId, setRubricId] = useState<RubricId>(() => rubricForKind(initial.kind).id);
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
    onSuccess: (outcome, input) => {
      setCurrent({ entry: outcome.entry, saved: outcome.saved, fresh: true });
      if (outcome.saved) setEntries(outcome.entries);
      // Ready for the next attempt: the skill stays, the old photo goes.
      setLastRun(input);
      setFile(null);
      setFocus("");
    },
  });

  const rubric = rubricById(rubricId);
  const choice = RUBRIC_CHOICES.find((item) => item.id === rubricId) ?? RUBRIC_CHOICES[0];
  const earlier = previousAttempt(entries, skill, rubricId);
  const busy = tool.isPending || preparing;

  const pickFile = (next: File | null) => {
    setFile(next);
    setFileError(null);
    if (next && !next.type.startsWith("image/")) setFileError("Choose an image file (JPEG, PNG or WEBP).");
    else if (next && next.size > MAX_RAW_BYTES) setFileError("This photo is too large to read. Choose a smaller one.");
  };

  const run = async () => {
    setFileError(null);
    setSkillError(null);
    const checked = validateInput({ skill, focus, level, thumbnail: "" });
    if (!file) setFileError("Add a photo first.");
    if (!checked.ok) setSkillError(checked.error);
    if (!file || !checked.ok) return;
    setPreparing(true);
    try {
      const prepared = await prepareImageForUpload(file);
      const problem = checkImageMeta(prepared.type, prepared.size);
      if (problem) {
        setFileError(problem);
        return;
      }
      const thumbnail = keepThumbnail ? await makeThumbnail(prepared) : "";
      tool.execute({ file: prepared, skill: checked.value.skill, focus: checked.value.focus, level, rubric: rubricId, thumbnail });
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

  const renderResult = ({ entry, saved, fresh }: OpenCritique) => (
    <FeedbackResult
      entry={entry}
      saved={saved}
      previous={previousAttempt(entries, entry.skill, entry.rubricId, entry.createdAt)}
      onRegenerate={fresh && lastRun ? () => tool.execute(lastRun) : undefined}
      disabled={busy}
    />
  );

  return (
    <ExplainerPageShell
      title="Visual Feedback"
      description="A second pair of eyes on your practice: add a photo, get the one or two things to fix next and a drill, then retake it and see if the fix shows."
      busy={busy}
      busyLabel={preparing ? "Preparing your photo…" : "Reading your photo and writing feedback…"}
      hasResult={Boolean(current)}
      backLabel="New photo"
      onStop={tool.cancel}
      form={
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <SkillLoop
            entries={entries}
            activeSkill={skill}
            busy={busy}
            onRetake={(card) => {
              setSkill(card.skill);
              setRubricId(rubricById(card.rubricId).id);
              setSkillError(null);
            }}
          />
          <fieldset className="space-y-1.5" disabled={busy}>
            <legend className="mb-1.5 text-sm font-medium">What kind of photo?</legend>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
              {RUBRIC_CHOICES.map((item) => (
                <label
                  key={item.id}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-1 text-center text-xs font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring lg:min-h-9 ${
                    rubricId === item.id ? "border-primary bg-primary/10 text-foreground" : "border-transparent text-muted-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    name="vf_rubric"
                    value={item.id}
                    checked={rubricId === item.id}
                    onChange={() => setRubricId(item.id)}
                    className="sr-only"
                  />
                  {item.label}
                </label>
              ))}
            </div>
            <p className="text-sm text-muted-foreground sm:text-xs">
              Rated on: {rubric.criteria.map((criterion) => criterion.label.toLowerCase()).join(", ")}.
              {rubricId === "physical" ? " A photo cannot judge movement or power, and this is not a medical check or proof that your form is safe." : ""}
            </p>
          </fieldset>
          <FileUploadField
            label="Photo"
            htmlFor="vf_file"
            value={file}
            onChange={pickFile}
            error={fileError ?? undefined}
            hint="Use good light and show the whole subject."
            disabled={busy}
          />
          <div className="space-y-2">
            <InputField
              label="What is it?"
              htmlFor="vf_skill"
              value={skill}
              onChange={(event) => {
                setSkill(event.target.value);
                setSkillError(null);
              }}
              placeholder={choice.example}
              maxLength={SKILL_MAX}
              disabled={busy}
              voice
              error={skillError ?? undefined}
              hint={earlier ? "You have done this before: the new critique checks last time's fixes." : undefined}
            />
            {earlier && earlier.fixes.length > 0 && (
              <section aria-labelledby="vf-last-fixes" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
                <h2 id="vf-last-fixes" className="font-medium">
                  Last time you were asked to fix
                </h2>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-muted-foreground">
                  {earlier.fixes.slice(0, 3).map((fix, index) => (
                    <li key={index}>{fix}</li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">Take the new photo after you have tried these.</p>
              </section>
            )}
          </div>
          <details className="rounded-lg border border-border">
            <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
              More options
              <span className="ml-auto pl-2 text-xs font-normal text-muted-foreground">
                {LEVEL_LABELS[level]}
                {focus.trim() ? " · question added" : ""}
              </span>
            </summary>
            <div className="space-y-4 border-t border-border p-3">
              <TextareaField
                label="A question to answer (optional)"
                htmlFor="vf_focus"
                value={focus}
                onChange={(event) => setFocus(event.target.value)}
                placeholder="e.g. Is the head too big?"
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
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 lg:h-9 lg:text-sm"
                >
                  {MASTER_SUBJECT_LEVELS.map((value) => (
                    <option key={value} value={value}>
                      {LEVEL_LABELS[value]}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={keepThumbnail}
                  onChange={(event) => setKeepThumbnail(event.target.checked)}
                  disabled={busy}
                  className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <span>
                  Keep a tiny thumbnail
                  <span className="block text-xs text-muted-foreground">Saved with the critique so you can recognise it.</span>
                </span>
              </label>
              <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
                {rubric.limits.map((limit) => (
                  <li key={limit}>{limit}</li>
                ))}
              </ul>
            </div>
          </details>
          <FormActions
            isPending={busy}
            error={tool.error}
            submitLabel="Get feedback"
            submitPendingLabel={preparing ? "Preparing photo…" : "Reading photo…"}
            note={`The photo and your text${earlier ? " (and last time's fixes)" : ""} go to an AI model. The photo is not saved, only a thumbnail if you keep one. The written critique is saved.`}
          />
        </form>
      }
      history={
        <div className="space-y-4">
          <TrendPanel entries={entries} />
          <FeedbackHistory
            entries={entries}
            openId={current && !current.fresh ? current.entry.id : null}
            onOpen={(entry) =>
              setCurrent((open) => (open?.entry.id === entry.id && !open.fresh ? null : { entry, saved: true, fresh: false }))
            }
            onDelete={removeEntry}
            busy={deleting || busy}
            error={historyError}
            renderOpen={(entry) => renderResult({ entry, saved: true, fresh: false })}
          />
        </div>
      }
      result={
        current ? (
          renderResult(current)
        ) : (
          <EmptyState
            icon={ScanEye}
            title="Your fixes will appear here"
            className="bg-transparent"
          >
            <p>Add a photo and name it, for example a quick figure drawing. You get the one or two things to fix, a drill, what is working, and ratings.</p>
            <div className="mt-3 rounded-md border border-border bg-card p-3 text-left text-xs">
              <p className="font-medium text-foreground">Example: &ldquo;Figure drawing&rdquo; · Drawing or art</p>
              <p className="mt-1.5">
                <span className="font-medium text-foreground">Fix next:</span> push the head line higher so the figure fills more of the frame.
              </p>
              <p className="mt-1">
                <span className="font-medium text-foreground">Drill:</span> five one-minute gestures of the same pose.
              </p>
              <p className="mt-1.5 text-muted-foreground">Sample text, not your data.</p>
            </div>
          </EmptyState>
        )
      }
    />
  );
}
