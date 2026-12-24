// src/features/practice/debate/components/pages/DebatePage.tsx
/**
 * Debate Engine page: build a persona, debate it turn by turn, and get the
 * judge's verdict.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Swords } from "lucide-react";
import { FormSection } from "@/components/ui/form-layout";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  InputField,
  SliderField,
} from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import {
  coachDebateStatementAction,
  createPersonaAction,
  debateTurnAction,
  getDebateRecordAction,
  judgeDebateAction,
} from "../../actions";
import {
  ARCHETYPE_PRESETS,
  DEBATE_TOPIC_PRESETS,
  INFLUENCE_PRESETS,
  STYLE_PRESETS,
  archetypeOptions,
  influenceOptions,
  resolvePreset,
  styleOptions,
} from "../../lib/options";
import { SESSION_KEY, STORAGE_KEY, newId } from "../../lib/constants";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import {
  PersonaFormSchema,
  type CoachNotes,
  type CoachRequest,
  type DebateRecord as DebateRecordData,
  type DebateSession,
  type DebateSide,
  type PersonaFormValues,
  type PersonaProfile,
  type PersonaResponse,
  type TurnPayload,
  type DebateTurnResponse,
  type JudgeResponse,
} from "../../types";
import { DebateBoard } from "../results/DebateBoard";
import { DebateRecord as DebateRecordCard } from "../results/DebateRecord";
import { DebateTopicField } from "../fields/DebateTopicField";

const DEFAULTS: PersonaFormValues = {
  archetype: "Cynical Academic",
  style: "data-driven",
  intensity: 7,
  influences: "Keynes, Behavioral Economics",
  topic: "Universal Basic Income",
  side: "con",
};

export function DebatePage() {
  const persisted = usePersistedForm<PersonaFormValues, PersonaResponse>({
    schema: PersonaFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = usePersistedState<DebateSession | null>({
    key: SESSION_KEY,
    initialValue: null,
  });

  const hasSession = Boolean(session.value);
  const [record, setRecord] = useState<DebateRecordData | null>(null);

  // The record is shown on the empty view. Reload it whenever that view appears, so a debate
  // judged a moment ago is included once the user leaves it.
  useEffect(() => {
    if (hasSession) return;
    let active = true;
    getDebateRecordAction()
      .then((data) => {
        if (active) setRecord(data);
      })
      .catch(() => {
        if (active) setRecord(null);
      });
    return () => {
      active = false;
    };
  }, [hasSession]);

  const start = useToolRequest<
    PersonaFormValues,
    { pro: PersonaProfile; con: PersonaProfile; topic: string }
  >({
    run: async (values) => {
      const [pro, con] = await Promise.all([
        createPersonaAction({ ...values, side: "pro" }),
        createPersonaAction({ ...values, side: "con" }),
      ]);
      return { pro: pro.persona, con: con.persona, topic: values.topic };
    },
    onSuccess: (result) => {
      session.setValue({
        topic: result.topic,
        proPersona: result.pro,
        conPersona: result.con,
        history: [],
        log: [
          {
            role: "assistant",
            content: `**${result.pro.persona_name}** (for) and **${result.con.persona_name}** (against) are ready on "${result.topic}". Each turn, pick a side and either type the argument yourself or generate it with AI.`,
          },
        ],
        lastTurn: null,
        proTranscript: "",
        conTranscript: "",
        complete: false,
        verdict: null,
        statements: [],
      });
    },
  });

  /**
   * Records one statement in the chat, the history sent to the model, the transcript for the judge,
   * and the statement list (used for coaching and the transcript download).
   * The label says whether the user typed the statement or the AI wrote it.
   */
  const appendStatement = (
    prev: DebateSession,
    side: DebateSide,
    statement: string,
    lastTurn: DebateTurnResponse | null,
    source: "typed" | "ai"
  ): DebateSession => {
    const persona = side === "pro" ? prev.proPersona : prev.conPersona;
    const sideLabel = side.toUpperCase();
    const origin = source === "ai" ? "AI-generated" : "You typed";
    return {
      ...prev,
      // The side is part of the content, so the model can tell its own statements from the opponent's.
      history: [...prev.history, { role: "user", content: `${sideLabel}: ${statement}` }],
      log: [
        ...prev.log,
        { role: "assistant", content: `**${sideLabel} (${persona.persona_name})** · *${origin}*: ${statement}` },
      ],
      statements: [
        ...(prev.statements ?? []),
        { id: newId(), side, source, text: statement, coach: null },
      ],
      lastTurn,
      proTranscript: side === "pro" ? prev.proTranscript + `${statement}\n\n` : prev.proTranscript,
      conTranscript: side === "con" ? prev.conTranscript + `${statement}\n\n` : prev.conTranscript,
    };
  };

  const turn = useToolRequest<TurnPayload, { response: DebateTurnResponse; side: DebateSide }>({
    run: async ({ side, text, strategy, evidence, length }) => {
      const current = session.value;
      if (!current) throw new Error("No active debate session.");
      const persona = side === "pro" ? current.proPersona : current.conPersona;
      const response = await debateTurnAction({
        system_prompt: persona.system_prompt,
        topic: current.topic,
        history: current.history,
        strategy,
        evidence: evidence || undefined,
        instructions: text || undefined,
        length,
      });
      return { response, side };
    },
    onSuccess: ({ response, side }) => {
      const current = session.value;
      if (!current) return;
      session.setValue((prev) =>
        prev ? appendStatement(prev, side, response.spoken_argument, response, "ai") : prev
      );
    },
  });

  const regenSideRef = useRef<DebateSide>("pro");
  const regen = useToolRequest<DebateSide, PersonaResponse>({
    run: (side) => {
      const values = persisted.form.getValues();
      return createPersonaAction({ ...values, side });
    },
    onSuccess: (result) => {
      const side = regenSideRef.current;
      session.setValue((prev) => {
        if (!prev) return prev;
        // Earlier statements keep the old name, so say when the persona changed.
        const note = {
          role: "assistant" as const,
          content: `**${side.toUpperCase()}** persona regenerated. Earlier statements keep the previous persona's name.`,
        };
        return side === "pro"
          ? { ...prev, proPersona: result.persona, log: [...prev.log, note] }
          : { ...prev, conPersona: result.persona, log: [...prev.log, note] };
      });
    },
  });

  const coach = useToolRequest<
    { id: string; request: CoachRequest },
    { id: string; notes: CoachNotes }
  >({
    run: async ({ id, request }) => {
      const result = await coachDebateStatementAction(request);
      const notes: CoachNotes = {
        strength: result.strength,
        weakness: result.weakness,
        suggestion: result.suggestion,
        rating: result.rating,
      };
      return { id, notes };
    },
    onSuccess: ({ id, notes }) => {
      session.setValue((prev) =>
        prev
          ? {
              ...prev,
              statements: (prev.statements ?? []).map((item) =>
                item.id === id ? { ...item, coach: notes } : item
              ),
            }
          : prev
      );
    },
  });

  const judge = useToolRequest<{ session: DebateSession }, JudgeResponse>({
    run: async ({ session: current }) =>
      judgeDebateAction({
        topic: current.topic,
        pro_transcript: current.proTranscript,
        con_transcript: current.conTranscript,
      }),
    onSuccess: (result) => {
      const current = session.value;
      if (!current) return;
      session.setValue({ ...current, complete: true, verdict: result });
    },
  });

  const errors = persisted.form.formState.errors;
  const isPending = start.isPending || turn.isPending || judge.isPending || regen.isPending;

  // Shown in the result panel while a run is in flight, with a way to stop waiting.
  const busyLabel = start.isPending
    ? "Building the Pro and Con personas…"
    : regen.isPending
      ? "Regenerating the persona…"
      : turn.isPending
        ? "Writing the statement…"
        : judge.isPending
          ? "The judge is weighing both sides…"
          : undefined;

  const stopWaiting = () => {
    start.cancel();
    turn.cancel();
    regen.cancel();
    judge.cancel();
  };

  const handleSubmitPersona = persisted.form.handleSubmit((values) => {
    // A new persona replaces the debate on screen, so confirm first. The topic names what is lost.
    if (
      session.value &&
      !window.confirm(
        `Replace the debate on "${session.value.topic}" with a new persona? Its statements on screen will be lost.`
      )
    ) {
      return;
    }
    // "Random" picks become real values here. Each field shows its pick so it can be edited.
    const resolved = {
      topic: resolvePreset(values.topic, DEBATE_TOPIC_PRESETS),
      archetype: resolvePreset(values.archetype, ARCHETYPE_PRESETS),
      style: resolvePreset(values.style, STYLE_PRESETS),
      influences: resolvePreset(values.influences, INFLUENCE_PRESETS),
    };
    (Object.keys(resolved) as (keyof typeof resolved)[]).forEach((key) => {
      if (resolved[key] !== values[key]) persisted.form.setValue(key, resolved[key]);
    });
    start.execute({ ...values, ...resolved });
  });

  const handleFinalizeTopic = (topic: string, build: boolean) => {
    persisted.form.setValue("topic", topic, { shouldDirty: true, shouldValidate: true });
    if (build) void handleSubmitPersona();
  };

  const handleNewDebate = () => {
    session.setValue(null);
    persisted.resetDraft();
  };

  const handleTurn = (payload: TurnPayload) => {
    const current = session.value;
    if (!current) return;
    if (payload.mode === "type") {
      session.setValue((prev) =>
        prev ? appendStatement(prev, payload.side, payload.text.trim(), null, "typed") : prev
      );
    } else {
      turn.execute(payload);
    }
  };

  const handleJudge = () => {
    const current = session.value;
    // The button is disabled until both sides have spoken. Check again here as well.
    if (!current || !current.proTranscript.trim() || !current.conTranscript.trim()) return;
    judge.execute({ session: current });
  };

  const handleCoach = (id: string) => {
    const current = session.value;
    if (!current) return;
    const statements = current.statements ?? [];
    const target = statements.find((item) => item.id === id);
    if (!target) return;
    const context = statements
      .filter((item) => item.id !== id)
      .slice(-6)
      .map((item) => ({ side: item.side, text: item.text }));
    coach.execute({
      id,
      request: { topic: current.topic, side: target.side, statement: target.text, context },
    });
  };

  const handleUpdatePersona = (side: DebateSide, persona: PersonaProfile) => {
    session.setValue((prev) => {
      if (!prev) return prev;
      return side === "pro"
        ? { ...prev, proPersona: persona }
        : { ...prev, conPersona: persona };
    });
  };

  const handleRegenerate = (side: DebateSide) => {
    regenSideRef.current = side;
    regen.execute(side);
  };

  return (
    <ExplainerPageShell
      title="Debate Engine"
      description="Generate opposing Pro and Con personas, play both sides turn by turn — typing statements yourself or generating them with AI — and get a judge's verdict. Edit either persona anytime."
      hasResult={Boolean(session.value)}
      busy={isPending}
      busyLabel={busyLabel}
      onStop={stopWaiting}
      backLabel="Back to setup"
      resultLabel="View debate"
      headerAction={
        // Reset only touches the form, so the debate on screen is kept. Clear also ends the
        // debate, so it keeps its two-tap confirm; reset gets one too, since it replaces typed input.
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          confirmReset
          onClear={handleNewDebate}
          disabled={isPending}
        />
      }
      form={
        <form onSubmit={handleSubmitPersona} className="space-y-6">
          <FormSection title="Persona" description="Who the debater is and how they speak.">
            <CustomSelectField
              label="Archetype"
              name="archetype"
              htmlFor="debate_archetype"
              control={persisted.form.control}
              options={archetypeOptions}
              disabled={start.isPending}
              error={errors.archetype?.message}
              placeholder="Choose an archetype"
              customPlaceholder="e.g. Ruthless Venture Capitalist"
            />
            <CustomSelectField
              label="Speech Style"
              name="style"
              htmlFor="debate_style"
              control={persisted.form.control}
              options={styleOptions}
              disabled={start.isPending}
              error={errors.style?.message}
              placeholder="Choose a speech style"
              customPlaceholder="e.g. courtroom-formal, heavy on metaphor"
            />
            <CustomSelectField
              label="Influences"
              name="influences"
              htmlFor="debate_influences"
              control={persisted.form.control}
              options={influenceOptions}
              disabled={start.isPending}
              error={errors.influences?.message}
              placeholder="Choose influences"
              customPlaceholder="Comma-separated, e.g. Sartre, Game Theory"
            />
          </FormSection>

          <FormSection title="Topic" description="The motion the two personas will argue.">
            <DebateTopicField
              control={persisted.form.control}
              error={errors.topic?.message}
              disabled={start.isPending}
              onFinalize={handleFinalizeTopic}
            />
          </FormSection>

          <FormSection
            title="More options"
            description="Intensity and constraints."
            collapsible
            defaultOpen={false}
            forceOpen={Boolean(errors.intensity || errors.custom_constraints)}
          >
            <SliderField
              label="Rhetorical Intensity"
              name="intensity"
              htmlFor="debate_intensity"
              control={persisted.form.control}
              min={1}
              max={10}
              formatValue={(value) => `${value}/10`}
              disabled={start.isPending}
            />
            <InputField
              label="Custom Constraints (optional)"
              htmlFor="debate_constraints"
              placeholder="e.g. Never uses emojis"
              disabled={start.isPending}
              {...persisted.form.register("custom_constraints")}
              error={errors.custom_constraints?.message}
            />
          </FormSection>
          <FormActions
            isPending={start.isPending}
            error={start.error}
            submitLabel={session.value ? "Build a new persona" : "Build persona"}
            submitPendingLabel="Crafting the persona…"
            note="Sends the topic, archetype, style, and influences to the AI model to write both personas."
          />
        </form>
      }
      result={
        session.value ? (
          <DebateBoard
            session={session.value}
            isPending={isPending}
            error={turn.error ?? judge.error ?? regen.error}
            onTurn={handleTurn}
            onJudge={handleJudge}
            onUpdatePersona={handleUpdatePersona}
            onRegenerate={handleRegenerate}
            regenPending={regen.isPending}
            onCoach={handleCoach}
            coachPending={coach.isPending}
            coachError={coach.error}
          />
        ) : (
          <div className="space-y-4">
            <DebateRecordCard record={record} />
            <EmptyResult
              icon={Swords}
              title="No persona yet"
              description={'Define an archetype, style, and topic, then face your opponent. Try "Cynical Academic" on "Universal Basic Income", or pick a topic with Suggest topics.'}
            />
          </div>
        )
      }
    />
  );
}
