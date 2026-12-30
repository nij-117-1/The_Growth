// src/features/practice/executive-eq/components/pages/ExecutiveEqPage.tsx
/**
 * Executive EQ Simulator page. Two views: setup, then the meeting. In the meeting each reply can go to
 * the coach (feedback, then revise) or to the NPC (the scene moves on). Coach feedback sits beside the
 * chat, never inside it.
 */

"use client";

import { useState } from "react";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { evaluateResponseAction, hintAction, startScenarioAction, turnAction } from "../../actions";
import { SaveToggle } from "@/features/people/components/SaveToggle";
import { useAccountHistory } from "@/features/people/components/use-history";
import type { EqItem } from "@/features/people/lib/model";
import { unwrapAction } from "@/lib/action-result";
import {
  RANDOM_CHOICE,
  ScenarioFormSchema,
  type EvaluateRequest,
  type EvaluateResponse,
  type ExecutiveEqSession,
  type HintRequest,
  type ProgressEntry,
  type ScenarioFormValues,
  type ScenarioResponse,
  type TurnRequest,
  type TurnResponse,
} from "../../types";
import { characterSheet, meetingContext } from "../../lib/context";
import { ExecutiveEqBoard } from "../results/ExecutiveEqBoard";
import { SetupForm } from "../setup/SetupForm";

// v2: sessions hold coach reviews apart from the chat, and form values can be "random", so older
// saved forms and simulations are ignored.
const STORAGE_KEY = "practice.executive-eq.form.v2";
const SESSION_KEY = "practice.executive-eq.session.v2";
// Coach grades, kept across simulations in the same saved session.
const PROGRESS_KEY = "practice.executive-eq.progress.v1";
const MAX_PROGRESS = 50;

const DEFAULTS: ScenarioFormValues = {
  user_role: RANDOM_CHOICE,
  narrative_arc: RANDOM_CHOICE,
  learning_focus: RANDOM_CHOICE,
  difficulty_level: RANDOM_CHOICE,
  industry_context: RANDOM_CHOICE,
};

const toItem = (entry: ProgressEntry): EqItem => ({ id: entry.at, ...entry });

/** A simulation counts as work once the user has sent a reply or typed one. */
function hasWork(session: ExecutiveEqSession | null): boolean {
  return Boolean(session && (session.log.some((message) => message.role === "user") || session.draft.trim()));
}

/** A suggested reply, tagged with the NPC line it answers so a late one is not shown against a newer line. */
interface HintState {
  hint: string;
  forStatement: string;
}

async function runHint(request: HintRequest): Promise<HintState> {
  const response = unwrapAction(await hintAction(request));
  return { hint: response.hint, forStatement: request.npc_last_statement };
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the coach grades sit in a strip under the meeting title, so progress is seen without opening the panel below; the coach panel's empty state shows a fixed example review (labelled as not AI); the coach's loading and error use the shared state blocks; cards drop their default padding so the conversation starts at the top.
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
  const progress = usePersistedState<ProgressEntry[]>({
    key: PROGRESS_KEY,
    initialValue: [],
  });
  const account = useAccountHistory<EqItem>("executive-eq", progress.value.map(toItem));
  const current = session.value;
  // The setup form is open over an existing meeting only when the user asks for a new one.
  const [showSetup, setShowSetup] = useState(false);
  const [startedId, setStartedId] = useState<string | null>(null);

  const hint = useToolRequest<HintRequest, HintState>({ run: runHint });

  const start = useToolRequest<ScenarioFormValues, ScenarioResponse>({
    run: (input) => startScenarioAction(input).then(unwrapAction),
    onSuccess: (result) => {
      const opening = result.opening_hook;
      hint.reset();
      coach.reset();
      npcTurn.reset();
      setShowSetup(false);
      setStartedId(result.id);
      window.scrollTo({ top: 0 });
      session.setValue({
        scenario: result,
        narrativeArc: result.narrative_arc,
        chatHistory: [{ role: "npc", content: opening }],
        log: [{ role: "assistant", content: opening }],
        grades: [],
        coach: null,
        draft: "",
        scenarioContext: result.setting_description,
        npcLastStatement: opening,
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
      evaluation: unwrapAction(await evaluateResponseAction(request)),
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
      const entry = { at: new Date().toISOString(), grade: evaluation.strategic_grade, status: evaluation.status_impact };
      progress.setValue([...progress.value, entry].slice(-MAX_PROGRESS));
      void account.add(toItem(entry));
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
      nextMove: unwrapAction(await turnAction(request)),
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
        scenarioContext: nextMove.meeting_scenario,
        npcLastStatement: nextMove.npc_dialogue,
      });
    },
  });

  const isPending = start.isPending || coach.isPending || npcTurn.isPending;
  // Show a suggested reply only while it still answers the NPC's current line.
  const visibleHint =
    current && hint.data && hint.data.forStatement === current.npcLastStatement ? hint.data.hint : null;

  const discardSimulation = () => {
    if (
      hasWork(current) &&
      !window.confirm(
        "Discard this simulation? Its conversation, your draft, and its coach feedback will be lost. Your progress history is kept.",
      )
    ) {
      return;
    }
    coach.reset();
    npcTurn.reset();
    hint.reset();
    session.setValue(null);
    persisted.resetDraft();
    setShowSetup(false);
  };

  const handleStart = (values: ScenarioFormValues) => {
    if (
      hasWork(current) &&
      !window.confirm("Start a new meeting? This discards the current conversation and your draft. This cannot be undone.")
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
      scenario_context: meetingContext(current, true),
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
      user_customization: characterSheet(current),
      seed: current.scenario.npc_profile.hidden_motive || current.scenario.scenario_title,
    });
  };

  const handleRequestHint = () => {
    if (!current) return;
    hint.execute({
      scenario_context: meetingContext(current, false),
      npc_last_statement: current.npcLastStatement,
      learning_focus: current.scenario.learning_focus,
    });
  };

  const handleUseHint = (suggestion: string) => {
    if (!current) return;
    if (current.draft.trim() && !window.confirm("Replace your current draft with this line? Your draft will be lost.")) {
      return;
    }
    handleDraftChange(suggestion);
    hint.reset();
  };

  const handleClearProgress = () => {
    if (!window.confirm("Clear the coach grade history across all meetings? This cannot be undone.")) return;
    progress.setValue([]);
    if (account.on) void account.clear();
  };

  const inMeeting = current !== null && !showSetup;

  return (
    <>
      <DraftStatus
        status={persisted.status}
        onReset={discardSimulation}
        onClear={discardSimulation}
        confirmReset
        disabled={isPending}
      />
      {!session.hydrated ? (
        <p role="status" className="p-6 text-center text-sm text-muted-foreground">
          Loading your meeting…
        </p>
      ) : inMeeting ? (
        <ExecutiveEqBoard
          key={current.scenario.id}
          session={current}
          focusTitle={startedId === current.scenario.id}
          onNewScenario={() => {
            setStartedId(null);
            setShowSetup(true);
          }}
          isCoachPending={coach.isPending}
          isNpcPending={npcTurn.isPending}
          coachError={coach.error}
          npcError={npcTurn.error}
          hintText={visibleHint}
          isHintPending={hint.isPending}
          hintError={hint.error}
          progress={[...account.items].sort((a, b) => a.at.localeCompare(b.at))}
          onDraftChange={handleDraftChange}
          onSubmitToCoach={handleSubmitToCoach}
          onSubmitToNpc={handleSubmitToNpc}
          onRequestHint={handleRequestHint}
          onUseHint={handleUseHint}
          onClearProgress={handleClearProgress}
          onStopCoach={coach.cancel}
          onStopNpc={npcTurn.cancel}
        />
      ) : (
        <>
        <SetupForm
          form={persisted.form}
          isPending={start.isPending}
          error={start.error}
          hasSimulation={current !== null}
          onStart={handleStart}
          onStop={start.cancel}
          onBack={() => setShowSetup(false)}
        />
        <div className="mx-auto w-full max-w-2xl px-4 pb-6">
          <SaveToggle on={account.on} busy={account.busy} error={account.error} onChange={(on) => {
            if (!on) progress.setValue(account.items.map(({ at, grade, status }) => ({ at, grade, status })).reverse());
            void account.setSaving(on);
          }} />
        </div>
        </>
      )}
    </>
  );
}
