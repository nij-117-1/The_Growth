// src/features/practice/foresight-trainer/components/pages/ForesightTrainerPage.tsx
/**
 * Foresight Trainer page: set up a multi-scene decision scenario (every setting defaults to Random),
 * draft a choice and get coach feedback as often as you like, then commit to move the story on.
 * Finished scenarios are kept in a progress list on this device.
 */
"use client";

import { Compass } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { decideAction, reviewDraftAction, startForesightAction } from "../../actions";
import { recordScenario } from "../../lib/progress";
import { CUSTOM_OPTION_ID, decisionMessage, isReadyToCommit, sceneMessage } from "../../lib/session";
import {
  difficultyHelp,
  difficultyOptions,
  roleOptions,
  sceneCountOptions,
  settingOptions,
  stakesHelp,
  stakesOptions,
  themeOptions,
} from "../../lib/options";
import {
  CUSTOM_INSTRUCTIONS_MAX,
  RANDOM_CHOICE,
  ScenarioFormSchema,
  type DecisionRequest,
  type DecisionResponse,
  type ForesightHistoryEntry,
  type ForesightSession,
  type ReviewResponse,
  type ScenarioFormValues,
  type StartResponse,
} from "../../types";
import { ForesightBoard, type PendingAction } from "../results/ForesightBoard";
import { ForesightProgress } from "../ForesightProgress";

// v3: custom instructions, and the coach review is separate from the commit. Older saves are ignored.
const STORAGE_KEY = "practice.foresight-trainer.form.v3";
const SESSION_KEY = "practice.foresight-trainer.session.v3";
// Finished scenarios. Kept apart from the session, so they survive "New scenario".
const HISTORY_KEY = "practice.foresight-trainer.history.v1";

const DEFAULTS: ScenarioFormValues = {
  user_context: "",
  custom_instructions: "",
  role: RANDOM_CHOICE,
  theme: RANDOM_CHOICE,
  setting: RANDOM_CHOICE,
  difficulty: RANDOM_CHOICE,
  stakes: RANDOM_CHOICE,
  max_scenes: RANDOM_CHOICE,
};

const EMPTY_DRAFT: ForesightSession["draft"] = { optionId: null, customChoice: "", reasoning: "" };

function hasWork(session: ForesightSession | null): boolean {
  if (!session) return false;
  return (
    session.history.length > 0 ||
    session.log.some((message) => message.role === "user") ||
    session.draft.reasoning.trim() !== "" ||
    session.draft.customChoice.trim() !== ""
  );
}

/** Help under a select: the explanation for a fixed level. */
function helpFor(map: Record<string, string>, value: string): string {
  return map[value] ?? "";
}

/** The request the server needs for the current scene and draft. */
function requestFor(session: ForesightSession): DecisionRequest {
  const custom = session.draft.optionId === CUSTOM_OPTION_ID;
  return {
    blueprint: session.scenario.blueprint,
    theme: session.scenario.theme,
    custom_instructions: session.scenario.custom_instructions,
    scene_number: session.sceneNumber,
    max_scenes: session.scenario.max_scenes,
    scene_narrative: session.scene.scene_narrative,
    decision_point: session.scene.decision_point,
    options: session.options,
    option_id: custom ? null : session.draft.optionId,
    custom_choice: custom ? session.draft.customChoice.trim() : "",
    reasoning: session.draft.reasoning.trim(),
    history: session.history,
  };
}

export function ForesightTrainerPage() {
  const persisted = usePersistedForm<ScenarioFormValues, StartResponse>({
    schema: ScenarioFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = usePersistedState<ForesightSession | null>({
    key: SESSION_KEY,
    initialValue: null,
  });
  const progress = usePersistedState<ForesightHistoryEntry[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });
  const current = session.value;

  // Coach feedback on a draft. Nothing is recorded and the story does not move. The reply is tagged
  // with its scene, so a late review for an old scene is dropped.
  const review = useToolRequest<
    { scenarioId: string; sceneNumber: number; request: DecisionRequest },
    { scenarioId: string; sceneNumber: number; response: ReviewResponse }
  >({
    run: async ({ scenarioId, sceneNumber, request }) => ({
      scenarioId,
      sceneNumber,
      response: await reviewDraftAction(request),
    }),
    onSuccess: ({ scenarioId, sceneNumber, response }) => {
      session.setValue((cur) => {
        if (!cur || cur.scenario.id !== scenarioId || cur.sceneNumber !== sceneNumber || cur.complete) return cur;
        // The review replaces the last one. The consequences belong to a commit, so they are cleared.
        return { ...cur, review: response.review, consequences: null };
      });
    },
  });

  // Commit: the choice is locked in, the chat gets the decision, and the story moves on.
  const decide = useToolRequest<
    { scenarioId: string; sceneNumber: number; scenarioTitle: string; request: DecisionRequest },
    { scenarioId: string; sceneNumber: number; scenarioTitle: string; response: DecisionResponse }
  >({
    run: async ({ scenarioId, sceneNumber, scenarioTitle, request }) => ({
      scenarioId,
      sceneNumber,
      scenarioTitle,
      response: await decideAction(request),
    }),
    onSuccess: ({ scenarioId, sceneNumber, scenarioTitle, response }) => {
      const { immediate_effects, delayed_effects, hidden_reveal, new_complication, ...coach } = response.feedback;
      session.setValue((cur) => {
        if (!cur || cur.scenario.id !== scenarioId || cur.sceneNumber !== sceneNumber || cur.complete) return cur;
        const decisionLine = { role: "user" as const, content: decisionMessage(coach.choice, coach.reasoning) };
        const consequences = { immediate_effects, delayed_effects, hidden_reveal, new_complication };
        if (response.complete || !response.scene) {
          return {
            ...cur,
            complete: true,
            history: response.history,
            review: coach,
            consequences,
            report: response.report,
            draft: EMPTY_DRAFT,
            log: [...cur.log, decisionLine],
          };
        }
        const nextNumber = cur.sceneNumber + 1;
        return {
          ...cur,
          sceneNumber: nextNumber,
          scene: response.scene,
          options: response.options ?? cur.options,
          customOptionPrompt: response.custom_option_prompt ?? cur.customOptionPrompt,
          history: response.history,
          review: coach,
          consequences,
          draft: EMPTY_DRAFT,
          log: [
            ...cur.log,
            decisionLine,
            { role: "assistant" as const, content: sceneMessage(nextNumber, response.scene) },
          ],
        };
      });

      if (response.complete && response.report) {
        const average =
          response.history.reduce((sum, record) => sum + record.overall_score, 0) / response.history.length;
        progress.setValue((previous) =>
          recordScenario(previous, {
            scenarioId,
            title: scenarioTitle,
            archetype: response.report?.archetype ?? "",
            skill_assessment: response.report?.skill_assessment ?? "developing",
            average: Math.round(average * 10) / 10,
            decisions: response.history.length,
            endedAt: new Date().toISOString(),
          }),
        );
      }
    },
  });

  const start = useToolRequest<ScenarioFormValues, StartResponse>({
    run: startForesightAction,
    onSuccess: (result) => {
      review.reset();
      decide.reset();
      session.setValue({
        scenario: result.scenario,
        sceneNumber: 1,
        scene: result.scene,
        options: result.options,
        customOptionPrompt: result.custom_option_prompt,
        history: [],
        review: null,
        consequences: null,
        report: null,
        complete: false,
        draft: EMPTY_DRAFT,
        log: [{ role: "assistant", content: sceneMessage(1, result.scene) }],
      });
    },
  });

  const errors = persisted.form.formState.errors;
  const difficultyValue = persisted.form.watch("difficulty");
  const stakesValue = persisted.form.watch("stakes");

  const pending: PendingAction = decide.isPending ? "commit" : review.isPending ? "review" : null;
  const busy = start.isPending || pending !== null;
  const activeError = pending === "commit" ? decide.error : pending === "review" ? review.error : null;

  const discardScenario = () => {
    review.reset();
    decide.reset();
    start.reset();
    session.setValue(null);
    persisted.resetDraft();
  };

  const handleStart = (values: ScenarioFormValues) => {
    if (
      hasWork(current) &&
      !window.confirm("Start a new scenario? This discards the current story and your draft. This cannot be undone.")
    ) {
      return;
    }
    start.execute(values);
  };

  const handleDraftChange = (patch: Partial<ForesightSession["draft"]>) => {
    session.setValue((cur) => (cur ? { ...cur, draft: { ...cur.draft, ...patch } } : cur));
  };

  const handleReview = () => {
    if (!current || busy || current.complete || !isReadyToCommit(current.draft)) return;
    review.execute({
      scenarioId: current.scenario.id,
      sceneNumber: current.sceneNumber,
      request: requestFor(current),
    });
  };

  const handleCommit = () => {
    if (!current || busy || current.complete || !isReadyToCommit(current.draft)) return;
    decide.execute({
      scenarioId: current.scenario.id,
      sceneNumber: current.sceneNumber,
      scenarioTitle: `${current.scenario.theme} · ${current.scenario.role}`,
      request: requestFor(current),
    });
  };

  const handleClearProgress = () => {
    if (!window.confirm("Clear your finished scenarios and scores on this device? This cannot be undone.")) return;
    progress.setValue([]);
  };

  return (
    <ExplainerPageShell
      title="Foresight Trainer"
      description="Make decisions in a story where each choice changes what happens next. Ask the coach about a draft as often as you like, then commit to move the story on."
      hasResult={Boolean(current)}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={discardScenario}
          onClear={discardScenario}
          confirmReset
          disabled={busy}
        />
      }
      form={
        <>
          <form onSubmit={persisted.form.handleSubmit(handleStart)} className="space-y-4">
            <TextareaField
              label="Your situation (optional)"
              htmlFor="foresight_context"
              placeholder="Leave empty and the model invents one. Or describe a real situation: what you control and who you answer to."
              disabled={start.isPending}
              {...persisted.form.register("user_context")}
              error={errors.user_context?.message}
            />
            <TextareaField
              label="Custom instructions (optional)"
              htmlFor="foresight_custom_instructions"
              placeholder="Steer the story, for example: 'Set it in a rural hospital, keep the tone tense, no villains.'"
              disabled={start.isPending}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
            <p className="-mt-2 text-xs text-muted-foreground">
              Up to {CUSTOM_INSTRUCTIONS_MAX} characters. Applied to the opening scene, every later scene, and the coach.
            </p>
            <CustomSelectField
              label="Your role"
              name="role"
              htmlFor="foresight_role"
              control={persisted.form.control}
              options={roleOptions}
              disabled={start.isPending}
              customPlaceholder="e.g. Chief of staff, head of a school"
              error={errors.role?.message}
            />
            <CustomSelectField
              label="Skill to train"
              name="theme"
              htmlFor="foresight_theme"
              control={persisted.form.control}
              options={themeOptions}
              disabled={start.isPending}
              customPlaceholder="e.g. Negotiating with a regulator"
              error={errors.theme?.message}
            />
            <CustomSelectField
              label="Setting"
              name="setting"
              htmlFor="foresight_setting"
              control={persisted.form.control}
              options={settingOptions}
              disabled={start.isPending}
              customPlaceholder="e.g. Offshore wind farm"
              error={errors.setting?.message}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <SelectField
                  label="Difficulty"
                  name="difficulty"
                  htmlFor="foresight_difficulty"
                  control={persisted.form.control}
                  options={difficultyOptions}
                  disabled={start.isPending}
                  error={errors.difficulty?.message}
                />
                <p className="text-xs text-muted-foreground">{helpFor(difficultyHelp, difficultyValue)}</p>
              </div>
              <div className="space-y-1.5">
                <SelectField
                  label="Stakes"
                  name="stakes"
                  htmlFor="foresight_stakes"
                  control={persisted.form.control}
                  options={stakesOptions}
                  disabled={start.isPending}
                  error={errors.stakes?.message}
                />
                <p className="text-xs text-muted-foreground">{helpFor(stakesHelp, stakesValue)}</p>
              </div>
            </div>
            <SelectField
              label="Scenes"
              name="max_scenes"
              htmlFor="foresight_scenes"
              control={persisted.form.control}
              options={sceneCountOptions}
              disabled={start.isPending}
              error={errors.max_scenes?.message}
            />
            <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">AI-generated scenario.</span> The story, the options, and
              the coach are written by an AI model. Each coach request and each commit sends your reasoning, your
              custom instructions, and the story so far to that model. Do not enter personal or confidential details.
            </p>
            <FormActions
              isPending={start.isPending}
              error={start.error}
              submitLabel={current ? "Start a new scenario" : "Start scenario"}
              submitPendingLabel="Setting the scene…"
            />
          </form>
          <div className="mt-4">
            <ForesightProgress history={progress.value} onClear={handleClearProgress} />
          </div>
        </>
      }
      result={
        current ? (
          <ForesightBoard
            session={current}
            pending={pending}
            error={activeError}
            onDraftChange={handleDraftChange}
            onReview={handleReview}
            onCommit={handleCommit}
          />
        ) : (
          <EmptyResult
            icon={Compass}
            title="No scenario yet"
            description="Leave the settings on Random for a surprise, or choose your own. For example: you lead a product team, a rival offers to buy your roadmap, and you must choose before the board meets."
          />
        )
      }
    />
  );
}
