// src/features/practice/testing-portal/components/forms/McqForm.tsx
/**
 * MCQ generation form: topic, count, mode (practice or test), difficulty, the subskill it is for, and
 * the scenario. Wired to generateMcq (which saves the set on the server) with a persisted draft and
 * result. Subskill links come from the address (?skill=&sub=&mode=) or the active skill.
 * Data: the draft, the set and the answers are saved in this app's session, per user and per skill.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SliderField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { generateMcqAction } from "../../actions/generateMcq";
import { McqFormSchema, type McqFormValues, type McqItem, type McqResponse } from "../../types";
import { mcqQuestionTypeOptions } from "../../lib/options";
import { splitPastQuestions } from "../../lib/pastQuestions";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { McqResult } from "../results/McqResult";
import { PastQuestionsField } from "./PastQuestionsField";
import { AiDataNote } from "../AiNotice";
import { MoreOptions } from "./MoreOptions";
import { mcqActiveSkillAction, mcqContextAction } from "@/features/system/test-mode/actions";
import type { McqContext } from "@/features/system/test-mode/lib/mcq-context";
import { EXTRA_TIME_OPTIONS } from "@/features/system/test-mode/lib/time";

const STORAGE_KEY = "practice.testing-portal.mcq.v1";

const EXAMPLE_TOPICS = ["Python Concurrency", "Database Indexing", "HTTP Caching"] as const;
const DIFFICULTY_NAMES = ["Easy", "Normal", "Hard", "Expert"] as const;

const DEFAULTS: McqFormValues = {
  topic: "",
  question_type: "practical",
  num_questions: 3,
  difficulty_level: "intermediate",
  context_setting: "Senior Backend Engineer Interview",
  custom_instructions: "",
  past_questions: "",
  mode: "practice",
  difficulty: 2,
  extra_time: 0,
  skill_id: "",
  subskill_id: "",
};

export function McqForm() {
  const persisted = usePersistedForm<McqFormValues, McqResponse>({
    schema: McqFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { form } = persisted;
  const tool = useToolRequest<McqFormValues, McqResponse>({
    run: async (values) => unwrapAction(await generateMcqAction(values)),
    onSuccess: persisted.setResult,
  });

  // "Generate more" adds to the open practice set on the server, so the answer key stays in one place.
  const pendingAppend = useRef<{ items: McqItem[]; setId?: string } | null>(null);
  const appendTool = useToolRequest<McqFormValues, McqResponse>({
    run: async (values) => {
      const previous = pendingAppend.current;
      pendingAppend.current = null;
      return unwrapAction(await generateMcqAction(values, { extendSetId: previous?.setId }));
    },
    onSuccess: persisted.setResult,
  });

  const [questionType, difficulty, contextSetting, mode, skillId, subskillId] = useWatch({
    control: form.control,
    name: ["question_type", "difficulty", "context_setting", "mode", "skill_id", "subskill_id"],
  });
  const [context, setContext] = useState<McqContext | null>(null);

  // Address values and the active skill are applied once, after the saved draft has loaded.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const skill = params.get("skill");
    const sub = params.get("sub");
    if (skill) form.setValue("skill_id", skill);
    if (sub) form.setValue("subskill_id", sub);
    if (params.get("mode") === "test") form.setValue("mode", "test");
    if (!form.getValues("skill_id")) {
      void mcqActiveSkillAction().then((r) => {
        if (r.ok && r.data && !form.getValues("skill_id")) form.setValue("skill_id", r.data.id);
      });
    }
    // Runs once, on mount. The draft is restored in an earlier effect of the same hook.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The skill's subskills, and the chosen subskill's stage, last result and test gate.
  useEffect(() => {
    if (!skillId) return;
    let cancelled = false;
    void mcqContextAction(skillId, subskillId).then((r) => {
      if (cancelled) return;
      if (!r.ok) {
        setContext(null);
        // A subskill that is gone is dropped; the topic still works.
        if (subskillId) form.setValue("subskill_id", "");
        return;
      }
      setContext(r.data);
      // The suggested difficulty comes from the stage. The person can change it.
      if (r.data.selected) form.setValue("difficulty", r.data.selected.difficulty);
    });
    return () => {
      cancelled = true;
    };
  }, [skillId, subskillId, form]);

  const busy = tool.isPending || appendTool.isPending;
  const errors = form.formState.errors;
  // The persisted result holds the latest successful run (both tools save through setResult).
  const result = persisted.result;
  const testMode = mode === "test";

  const handleGenerateMore = () => {
    const current = persisted.result;
    if (!current || current.questions.length === 0) return;
    const existing = splitPastQuestions(form.getValues("past_questions"));
    const questions = current.questions.map((item) => item.question_text);
    pendingAppend.current = { items: current.questions, setId: current.setId };
    form.setValue("past_questions", Array.from(new Set([...existing, ...questions])).join("\n"));
    appendTool.execute(form.getValues());
  };

  // Only show the context of the skill that is chosen now, never a previous one.
  const shownContext = skillId && context && context.skill.id === skillId ? context : null;
  const selectedSub = shownContext?.selected ?? null;
  const gateBlocks = testMode && selectedSub !== null && !selectedSub.gate.allowed;

  return (
    <ExplainerPageShell
      title="MCQ Generator"
      description="Test what you really know before an interview or exam. Name a topic, answer the quiz, and see why each answer is right."
      hasResult={Boolean(result)}
      busy={busy}
      busyLabel={
        appendTool.isPending
          ? "Adding more questions. This can take a few seconds. Your current set is kept."
          : "Generating questions. This can take a few seconds. Your settings are kept."
      }
      onStop={() => {
        tool.cancel();
        appendTool.cancel();
      }}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={busy}
          confirmReset
        />
      }
      form={
        <form onSubmit={form.handleSubmit(tool.execute)} className="space-y-4">
          <fieldset className="space-y-2" disabled={busy}>
            <legend className="text-sm font-medium">Mode</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["practice", "Practice", "Hints and retries, fewer XP. No clock."],
                  ["test", "Test", "One try, no hints, a clock."],
                ] as const
              ).map(([value, label, help]) => (
                <Button
                  key={value}
                  type="button"
                  variant="outline"
                  aria-pressed={mode === value}
                  className={mode === value ? "h-auto flex-col items-start border-primary bg-primary/10 py-2 text-left" : "h-auto flex-col items-start py-2 text-left"}
                  onClick={() => form.setValue("mode", value)}
                >
                  <span className="font-semibold">{label}</span>
                  <span className="text-xs font-normal text-muted-foreground">{help}</span>
                </Button>
              ))}
            </div>
          </fieldset>

          {shownContext && (
            <div className="space-y-2 rounded-lg border border-border bg-card p-3">
              <Label htmlFor="mcq_subskill">For {shownContext.skill.name}</Label>
              <select
                id="mcq_subskill"
                aria-label="Subskill"
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm lg:h-9"
                disabled={busy}
                value={subskillId}
                onChange={(e) => form.setValue("subskill_id", e.target.value)}
              >
                <option value="">Topic only (no subskill)</option>
                {shownContext.subskills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {selectedSub && (
                <p className="text-xs text-muted-foreground">
                  Stage: {selectedSub.stageLabel}
                  {selectedSub.last ? `. Last: ${selectedSub.last.percent}% on ${selectedSub.last.day}` : ". Not tried yet"}
                </p>
              )}
              {gateBlocks && (
                <p role="alert" className="text-sm text-destructive">
                  {selectedSub?.gate.reason}
                </p>
              )}
            </div>
          )}

          <InputField
            label="Topic"
            htmlFor="mcq_topic"
            placeholder="e.g. Python Concurrency"
            disabled={busy}
            {...form.register("topic")}
            error={errors.topic?.message}
          />
          <SliderField
            label="Number of Questions"
            name="num_questions"
            htmlFor="mcq_num"
            control={form.control}
            min={1}
            max={10}
            formatValue={(value) => `${value} question${value === 1 ? "" : "s"}`}
            disabled={busy}
          />
          <div className="space-y-1">
            <Label htmlFor="mcq_difficulty_number">Difficulty</Label>
            <select
              id="mcq_difficulty_number"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm lg:h-9"
              disabled={busy}
              value={difficulty}
              onChange={(e) => form.setValue("difficulty", Number(e.target.value))}
            >
              {DIFFICULTY_NAMES.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          {testMode && (
            <div className="space-y-1">
              <Label htmlFor="mcq_extra_time">Extra time</Label>
              <select
                id="mcq_extra_time"
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm lg:h-9"
                disabled={busy}
                value={form.watch("extra_time")}
                onChange={(e) => form.setValue("extra_time", Number(e.target.value) as 0 | 25 | 50 | 100)}
              >
                {EXTRA_TIME_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p === 0 ? "None" : `+${p}%`}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">The clock starts when you press Generate.</p>
            </div>
          )}

          <MoreOptions
            summary={[questionType, DIFFICULTY_NAMES[difficulty - 1], contextSetting]}
            hasError={Boolean(
              errors.question_type || errors.context_setting || errors.custom_instructions || errors.past_questions
            )}
          >
            <CustomSelectField
              label="Question Type"
              name="question_type"
              htmlFor="mcq_question_type"
              control={form.control}
              options={mcqQuestionTypeOptions}
              disabled={busy}
              error={errors.question_type?.message}
              customPlaceholder="e.g. interactive coding"
            />
            <InputField
              label="Preparing for"
              htmlFor="mcq_context"
              placeholder="e.g. Senior Backend Engineer Interview"
              disabled={busy}
              {...form.register("context_setting")}
              error={errors.context_setting?.message}
            />
            <TextareaField
              label="Custom Instructions (optional)"
              htmlFor="mcq_instructions"
              placeholder="e.g. Focus on GIL trade-offs."
              disabled={busy}
              {...form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
            <PastQuestionsField
              name="past_questions"
              control={form.control}
              registration={form.register("past_questions")}
              htmlFor="mcq_past"
              disabled={busy}
              error={errors.past_questions?.message}
            />
          </MoreOptions>
          <AiDataNote />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel={testMode ? "Start test" : "Generate MCQs"}
            submitPendingLabel="Generating questions…"
            disabled={appendTool.isPending || gateBlocks}
            note={result ? "A new set replaces this one and your answers to it." : undefined}
          />
        </form>
      }
      result={
        result ? (
          <McqResult
            result={result}
            contextSetting={form.getValues("context_setting")}
            storageKey={STORAGE_KEY}
            onGenerateMore={handleGenerateMore}
            isGeneratingMore={appendTool.isPending}
            generateMoreError={appendTool.error}
            onNewSet={() => persisted.setResult(null)}
            onFinished={(finished) => persisted.setResult((previous) => (previous ? { ...previous, finished } : previous))}
          />
        ) : (
          <div className="space-y-3">
            <EmptyResult
              icon={ListChecks}
              title="No questions yet"
              description="Fill in the form and generate to get a fresh set of multiple choice questions."
            />
            <div className="space-y-2 rounded-lg border border-border/60 bg-card p-4">
              <p className="text-sm font-medium">Try a topic</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_TOPICS.map((topic) => (
                  <Button
                    key={topic}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 lg:h-8"
                    disabled={busy}
                    onClick={() => {
                      // Fills the Topic field only; the user still presses Generate.
                      form.setValue("topic", topic, { shouldDirty: true, shouldValidate: true });
                      form.setFocus("topic");
                    }}
                  >
                    {topic}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )
      }
    />
  );
}
