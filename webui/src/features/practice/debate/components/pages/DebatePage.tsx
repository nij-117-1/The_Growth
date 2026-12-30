// src/features/practice/debate/components/pages/DebatePage.tsx
/**
 * Debate Engine page: pick a topic and a side, argue it against an AI opponent turn by turn,
 * and get a judge's verdict.
 */
"use client";

import { useEffect, useState } from "react";
import { FormSection } from "@/components/ui/form-layout";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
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
import { unwrapAction } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import {
  ARCHETYPE_PRESETS,
  DEBATE_TOPIC_PRESETS,
  INFLUENCE_PRESETS,
  SIDE_NAME,
  STYLE_PRESETS,
  archetypeOptions,
  influenceOptions,
  resolvePreset,
  styleOptions,
} from "../../lib/options";
import { PAST_KEY, SESSION_KEY, STORAGE_KEY, newId } from "../../lib/constants";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import {
  PersonaFormSchema,
  type CoachNotes,
  type CoachRequest,
  type DebateRecord as DebateRecordData,
  type DebateSession,
  type DebateSide,
  type PastVerdict,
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
import { SideField } from "../fields/SideField";

const DEFAULTS: PersonaFormValues = {
  archetype: "Cynical Academic",
  style: "data-driven",
  intensity: 7,
  influences: "Keynes, Behavioral Economics",
  topic: "Universal Basic Income",
  side: "con",
  mySide: "pro",
};

const STEPS = ["Set up", "Argue", "Verdict"];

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

  const past = usePersistedState<PastVerdict[]>({ key: PAST_KEY, initialValue: [] });

  const hasSession = Boolean(session.value);
  const [record, setRecord] = useState<DebateRecordData | null>(null);

  // The record is shown while no debate is open. The short delay lets a just-cleared debate
  // finish saving first.
  useEffect(() => {
    if (hasSession) return;
    let active = true;
    const timer = setTimeout(() => {
      getDebateRecordAction()
        .then(unwrapAction)
        .then((data) => {
          if (active) setRecord(data);
        })
        .catch(() => {
          if (active) setRecord(null);
        });
    }, 1000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [hasSession]);

  /** Keeps a judged debate in the record before it leaves the screen. */
  const archiveVerdict = () => {
    const current = session.value;
    if (!current?.verdict) return;
    const { winner, pro_score, con_score } = current.verdict;
    const item: PastVerdict = {
      topic: current.topic,
      userSide: current.userSide,
      winner,
      pro_score,
      con_score,
      at: new Date().toISOString(),
    };
    past.setValue((prev) => [item, ...prev].slice(0, 50));
  };

  const start = useToolRequest<
    PersonaFormValues,
    { pro: PersonaProfile; con: PersonaProfile }
  >({
    run: async (values) => {
      const [pro, con] = await Promise.all([
        createPersonaAction({ ...values, side: "pro" }).then(unwrapAction),
        createPersonaAction({ ...values, side: "con" }).then(unwrapAction),
      ]);
      return { pro: pro.persona, con: con.persona };
    },
    onSuccess: ({ pro, con }, values) => {
      const userSide = values.mySide ?? "pro";
      const opponent = userSide === "pro" ? con : pro;
      archiveVerdict();
      session.setValue({
        topic: values.topic,
        userSide,
        proPersona: pro,
        conPersona: con,
        history: [],
        log: [
          {
            role: "assistant",
            content:
              userSide === "both"
                ? `**${pro.persona_name}** (For) and **${con.persona_name}** (Against) are ready. Pick a side and add the opening statement.`
                : `I'm **${opponent.persona_name}**, and I'll argue ${userSide === "pro" ? "against" : "for"} this. You argue **${SIDE_NAME[userSide]}**. Make your opening argument, or let me open.`,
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
    const userSide = prev.userSide ?? "both";
    // The opponent's statements are always written by the model, so they say so too.
    const speaker =
      userSide === "both"
        ? `${SIDE_NAME[side]} · ${persona.persona_name} · ${source === "ai" ? "AI-generated" : "You typed"}`
        : side === userSide
          ? `You · ${SIDE_NAME[side]}${source === "ai" ? " · written by AI" : ""}`
          : `${persona.persona_name} · ${SIDE_NAME[side]} · AI-generated`;
    return {
      ...prev,
      // The side is part of the content, so the model can tell its own statements from the opponent's.
      history: [...prev.history, { role: "user", content: `${side.toUpperCase()}: ${statement}` }],
      log: [
        ...prev.log,
        { role: "assistant", content: `**${speaker}**\n\n${statement}` },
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

  // The request carries the session it was made from, so a reply can follow a statement that was
  // added in the same click.
  const turn = useToolRequest<TurnPayload & { from: DebateSession }, DebateTurnResponse>({
    run: ({ from, side, text, strategy, evidence, length }) =>
      debateTurnAction({
        system_prompt: (side === "pro" ? from.proPersona : from.conPersona).system_prompt,
        topic: from.topic,
        history: from.history,
        strategy,
        evidence: evidence || undefined,
        instructions: text || undefined,
        length,
      }).then(unwrapAction),
    onSuccess: (response, { side }) => {
      session.setValue((prev) => {
        if (!prev) return prev;
        // Only the opponent's notes and question are shown to the user.
        const notes = side === prev.userSide ? null : response;
        return appendStatement(prev, side, response.spoken_argument, notes, "ai");
      });
    },
  });

  const regen = useToolRequest<{ side: DebateSide; topic: string }, PersonaResponse>({
    run: ({ side, topic }) => {
      const values = persisted.form.getValues();
      return createPersonaAction({
        ...values,
        topic,
        side,
        archetype: resolvePreset(values.archetype, ARCHETYPE_PRESETS),
        style: resolvePreset(values.style, STYLE_PRESETS),
        influences: resolvePreset(values.influences, INFLUENCE_PRESETS),
      }).then(unwrapAction);
    },
    onSuccess: (result, { side }) => {
      session.setValue((prev) => {
        if (!prev) return prev;
        // Earlier statements keep the old name, so say when the persona changed.
        const note = {
          role: "assistant" as const,
          content: `The **${SIDE_NAME[side]}** debater is now **${result.persona.persona_name}**.`,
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
      const result = unwrapAction(await coachDebateStatementAction(request));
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
      }).then(unwrapAction),
    onSuccess: (result) => {
      session.setValue((prev) => (prev ? { ...prev, complete: true, verdict: result } : prev));
    },
  });

  const errors = persisted.form.formState.errors;
  const isPending = start.isPending || turn.isPending || judge.isPending || regen.isPending;

  // Turns report their own progress beside the composer, so the phone view does not jump.
  const shellBusy = start.isPending || judge.isPending || regen.isPending;
  const busyLabel = start.isPending
    ? "Preparing your opponent…"
    : regen.isPending
      ? "Rewriting the debater…"
      : judge.isPending
        ? "The judge is weighing both sides…"
        : undefined;

  const stopWaiting = () => {
    start.cancel();
    regen.cancel();
    judge.cancel();
  };

  const handleSubmitPersona = persisted.form.handleSubmit((values) => {
    // A new debate replaces the one on screen, so confirm first. The topic names what is lost.
    if (
      session.value?.statements?.length &&
      !window.confirm(
        `Replace the debate on "${session.value.topic}"? Its arguments will be removed. A verdict stays in your record.`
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

  const handleNewDebate = () => {
    archiveVerdict();
    session.setValue(null);
    persisted.resetDraft();
  };

  const handleTurn = (payload: TurnPayload) => {
    const current = session.value;
    if (!current) return;
    if (payload.mode === "ai") {
      turn.execute({ ...payload, from: current });
      return;
    }
    const next = appendStatement(current, payload.side, payload.text.trim(), null, "typed");
    session.setValue(next);
    // The opponent answers straight away. The typed text is not a direction for its reply.
    if (current.userSide && current.userSide !== "both") {
      turn.execute({
        ...payload,
        side: payload.side === "pro" ? "con" : "pro",
        mode: "ai",
        text: "",
        evidence: "",
        from: next,
      });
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
    if (session.value) regen.execute({ side, topic: session.value.topic });
  };

  return (
    // Adopted design (design-lab, 2026-12-30). Differs on purpose: title bar flush under the navbar with
    // the description behind an info button, no session list first, the form only at the start, the debate laid out as a match in rounds with a
    // scoreboard verdict, and the composer as a footer.
    <ExplainerPageShell
      layout="workspace"
      title="Debate Engine"
      description="Practise defending a position. You argue one side, an AI opponent pushes back, and a judge tells you who won and what to fix."
      hasResult={Boolean(session.value)}
      busy={shellBusy}
      busyLabel={busyLabel}
      onStop={stopWaiting}
      backLabel="Back to setup"
      resultLabel="Back to the debate"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          confirmReset
          onClear={handleNewDebate}
          disabled={isPending}
        />
      }
      form={
        // The shared submit row is painted for the page background; here it sits on the card.
        <form
          onSubmit={handleSubmitPersona}
          className="space-y-5 [&_[data-form-actions]]:border-0! [&_[data-form-actions]]:bg-card! [&_[data-form-actions]>div]:bg-card!"
        >
          {/* The introduction gives way on short screens, so the form fits without scrolling. */}
          <div className="space-y-2 [@media(max-height:760px)]:hidden">
            <h2 className="text-lg font-semibold">Set up your debate</h2>
            <ol className="flex items-center gap-2 text-xs font-medium">
              {STEPS.map((step, index) => (
                <li key={step} className="flex flex-1 items-center gap-2 last:flex-none" aria-current={index === 0 ? "step" : undefined}>
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border",
                      index === 0 ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className={index === 0 ? undefined : "text-muted-foreground"}>{step}</span>
                  {index < STEPS.length - 1 && <span aria-hidden className="h-px flex-1 bg-border" />}
                </li>
              ))}
            </ol>
          </div>
          <DebateTopicField control={persisted.form.control} disabled={start.isPending} />
          <SideField control={persisted.form.control} disabled={start.isPending} />

          <FormSection
            title="Choose your opponent's style (optional)"
            collapsible
            defaultOpen={false}
            forceOpen={Boolean(
              errors.archetype || errors.style || errors.influences || errors.intensity || errors.custom_constraints
            )}
          >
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
              label="Speech style"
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
            <SliderField
              label="Intensity"
              name="intensity"
              htmlFor="debate_intensity"
              control={persisted.form.control}
              min={1}
              max={10}
              formatValue={(value) => `${value}/10`}
              disabled={start.isPending}
            />
            <InputField
              label="Extra rules (optional)"
              htmlFor="debate_constraints"
              placeholder="e.g. Use plain English"
              disabled={start.isPending}
              {...persisted.form.register("custom_constraints")}
              error={errors.custom_constraints?.message}
            />
          </FormSection>
          <FormActions
            isPending={start.isPending}
            disabled={isPending}
            error={start.error}
            submitLabel={session.value ? "Start a new debate" : "Start debate"}
            submitPendingLabel="Preparing your opponent…"
            note="Your topic and opponent settings are sent to the AI model."
          />
        </form>
      }
      history={session.value ? undefined : <DebateRecordCard record={record} />}
      result={
        session.value ? (
          <DebateBoard
            key={`${session.value.topic}-${session.value.userSide}`}
            session={session.value}
            isPending={isPending}
            turnPending={turn.isPending}
            error={turn.error ?? judge.error ?? regen.error}
            onTurn={handleTurn}
            onStopTurn={turn.cancel}
            onJudge={handleJudge}
            onUpdatePersona={handleUpdatePersona}
            onRegenerate={handleRegenerate}
            regenPending={regen.isPending}
            onCoach={handleCoach}
            coachPending={coach.isPending}
            coachError={coach.error}
          />
        ) : null
      }
    />
  );
}
