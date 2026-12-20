// src/features/practice/executive-eq/components/pages/ExecutiveEqPage.tsx
/**
 * Executive EQ Trainer page: set up a high-stakes corporate simulation and reply to the NPC through
 * subtext. Each reply can go to the coach (feedback, then revise and resubmit) or to the NPC (the
 * scene moves on). Coach feedback sits beside the chat, never inside it.
 */
"use client";

import { Briefcase } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { SelectField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { evaluateResponseAction, startScenarioAction, turnAction } from "../../actions";
import {
  RANDOM_CHOICE,
  ScenarioFormSchema,
  type EvaluateRequest,
  type EvaluateResponse,
  type ExecutiveEqSession,
  type ScenarioFormValues,
  type ScenarioResponse,
  type TurnRequest,
  type TurnResponse,
} from "../../types";
import {
  difficultyOptions,
  industryOptions,
  learningFocusOptions,
  narrativeArcOptions,
  roleOptions,
} from "../../lib/options";
import { ExecutiveEqBoard } from "../results/ExecutiveEqBoard";

// v2: sessions hold coach reviews apart from the chat, and form values can be "random", so older
// saved forms and simulations are ignored.
const STORAGE_KEY = "practice.executive-eq.form.v2";
const SESSION_KEY = "practice.executive-eq.session.v2";

const DEFAULTS: ScenarioFormValues = {
  user_role: RANDOM_CHOICE,
  narrative_arc: RANDOM_CHOICE,
  learning_focus: RANDOM_CHOICE,
  difficulty_level: RANDOM_CHOICE,
  industry_context: RANDOM_CHOICE,
};

/** A simulation counts as work once the user has sent a reply or typed one. */
function hasWork(session: ExecutiveEqSession | null): boolean {
  return Boolean(session && (session.log.some((message) => message.role === "user") || session.draft.trim()));
}

export function ExecutiveEqPage() {
  const persisted = usePersistedForm<ScenarioFormValues, ScenarioResponse>({
    schema: ScenarioFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = usePersistedState<ExecutiveEqSession | null>({
    key: SESSION_KEY,
    initialValue: null,
  });
  const current = session.value;

  const start = useToolRequest<ScenarioFormValues, ScenarioResponse>({
    run: startScenarioAction,
    onSuccess: (result) => {
      const hook = result.opening_hook;
      session.setValue({
        scenario: result,
        narrativeArc: result.narrative_arc,
        chatHistory: [{ role: "npc", content: hook }],
        log: [{ role: "assistant", content: hook }],
        grades: [],
        coach: null,
        draft: "",
        lastBriefing: null,
        scenarioContext: result.setting_description,
        npcLastStatement: hook,
      });
    },
  });

  // Coach: evaluates one reply. The NPC does not respond and the chat does not change.
  const coach = useToolRequest<
    EvaluateRequest & { scenarioId: string },
    { scenarioId: string; response: string; evaluation: EvaluateResponse }
  >({
    run: async ({ scenarioId, ...request }) => ({
      scenarioId,
      response: request.user_response,
      evaluation: await evaluateResponseAction(request),
    }),
    onSuccess: ({ scenarioId, response, evaluation }) => {
      const now = session.value;
      // Drop the reply if the simulation was replaced while the coach was thinking.
      if (!now || now.scenario.id !== scenarioId) return;
      session.setValue({
        ...now,
        coach: { response, evaluation },
        grades: [...now.grades, evaluation],
      });
    },
  });

  // NPC: the reply joins the conversation and the NPC answers. Coach feedback is not part of it.
  const npcTurn = useToolRequest<
    TurnRequest & { scenarioId: string; response: string },
    { scenarioId: string; response: string; nextMove: TurnResponse }
  >({
    run: async ({ scenarioId, response, ...request }) => ({
      scenarioId,
      response,
      nextMove: await turnAction(request),
    }),
    onSuccess: ({ scenarioId, response, nextMove }) => {
      const now = session.value;
      if (!now || now.scenario.id !== scenarioId) return;
      session.setValue({
        ...now,
        draft: "",
        chatHistory: [
          ...now.chatHistory,
          { role: "user", content: response },
          { role: "npc", content: nextMove.npc_dialogue },
        ],
        log: [
          ...now.log,
          { role: "user", content: response },
          { role: "assistant", content: nextMove.npc_dialogue },
        ],
        lastBriefing: nextMove,
        scenarioContext: nextMove.meeting_scenario,
        npcLastStatement: nextMove.npc_dialogue,
      });
    },
  });

  const errors = persisted.form.formState.errors;
  const isPending = start.isPending || coach.isPending || npcTurn.isPending;

  const discardSimulation = () => {
    coach.reset();
    npcTurn.reset();
    session.setValue(null);
    persisted.resetDraft();
  };

  const handleStart = (values: ScenarioFormValues) => {
    if (
      hasWork(current) &&
      !window.confirm("Start a new simulation? This discards the current conversation and your draft. This cannot be undone.")
    ) {
      return;
    }
    start.execute(values);
  };

  const handleDraftChange = (draft: string) => {
    if (current) session.setValue({ ...current, draft });
  };

  const handleSubmitToCoach = (response: string) => {
    if (!current) return;
    const text = response.trim();
    if (!text) return;
    coach.execute({
      scenarioId: current.scenario.id,
      scenario_context: current.scenarioContext,
      npc_last_statement: current.npcLastStatement,
      user_response: text,
      learning_focus: current.scenario.learning_focus,
    });
  };

  const handleSubmitToNpc = (response: string) => {
    if (!current) return;
    const text = response.trim();
    if (!text) return;
    npcTurn.execute({
      scenarioId: current.scenario.id,
      response: text,
      previous_scenario: current.scenario.scenario_title,
      narrative_arc: current.narrativeArc,
      // The NPC's last line is already in the history, so only the new reply is added here.
      chat_history: [...current.chatHistory, { role: "user", content: text }],
      learning_focus: current.scenario.learning_focus,
      seed: current.scenario.npc_profile.hidden_motive || current.scenario.scenario_title,
    });
  };

  return (
    <ExplainerPageShell
      title="Executive EQ Trainer"
      description="Drop into a high-stakes corporate simulation where everything is said through subtext. Ask the coach for feedback on a reply, or send it to the NPC and see how the scene moves."
      hasResult={Boolean(current)}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={discardSimulation}
          onClear={discardSimulation}
          confirmReset
          disabled={isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(handleStart)} className="space-y-4">
          <CustomSelectField
            label="Your Role"
            name="user_role"
            htmlFor="eq_role"
            control={persisted.form.control}
            options={roleOptions}
            disabled={start.isPending}
            customPlaceholder="e.g. Head of Procurement, Board member"
            error={errors.user_role?.message}
          />
          <CustomSelectField
            label="Strategic Goal"
            name="narrative_arc"
            htmlFor="eq_arc"
            control={persisted.form.control}
            options={narrativeArcOptions}
            disabled={start.isPending}
            customPlaceholder="e.g. Stalling a merger without leaking it"
            error={errors.narrative_arc?.message}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Learning Focus"
              name="learning_focus"
              htmlFor="eq_focus"
              control={persisted.form.control}
              options={learningFocusOptions}
              disabled={start.isPending}
              error={errors.learning_focus?.message}
            />
            <SelectField
              label="Difficulty"
              name="difficulty_level"
              htmlFor="eq_difficulty"
              control={persisted.form.control}
              options={difficultyOptions}
              disabled={start.isPending}
              error={errors.difficulty_level?.message}
            />
          </div>
          <CustomSelectField
            label="Industry"
            name="industry_context"
            htmlFor="eq_industry"
            control={persisted.form.control}
            options={industryOptions}
            disabled={start.isPending}
            customPlaceholder="e.g. Aerospace, Telecoms"
            error={errors.industry_context?.message}
          />
          <p className="text-xs text-muted-foreground">
            Anything left on Random is chosen for you. Each start is a new scenario, even with the same settings.
          </p>
          <FormActions
            isPending={start.isPending}
            error={start.error}
            submitLabel={current ? "Start a new simulation" : "Start simulation"}
            submitPendingLabel="Setting the scene…"
          />
        </form>
      }
      result={
        current ? (
          <ExecutiveEqBoard
            key={current.scenario.id}
            session={current}
            isCoachPending={coach.isPending}
            isNpcPending={npcTurn.isPending}
            coachError={coach.error}
            npcError={npcTurn.error}
            onDraftChange={handleDraftChange}
            onSubmitToCoach={handleSubmitToCoach}
            onSubmitToNpc={handleSubmitToNpc}
          />
        ) : (
          <EmptyResult
            icon={Briefcase}
            title="No simulation yet"
            description="Set your role and goal, or leave them on Random, to enter the boardroom."
          />
        )
      }
    />
  );
}
