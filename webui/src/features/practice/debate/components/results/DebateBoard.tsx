// src/features/practice/debate/components/results/DebateBoard.tsx
/**
 * The debate: topic and judge button, the opponent (folded), the exchange with its composer,
 * coaching, and the verdict once judged.
 */
"use client";

import { useEffect, useRef } from "react";
import { Gavel, HelpCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { SIDE_NAME } from "../../lib/options";
import type { DebateSession, DebateSide, PersonaProfile, TurnPayload } from "../../types";
import { CoachCard } from "./CoachCard";
import { DebateComposer } from "./DebateComposer";
import { DebateVerdict, verdictTitle } from "./DebateVerdict";
import { PersonaCard } from "./PersonaCard";

interface DebateBoardProps {
  session: DebateSession;
  isPending: boolean;
  turnPending: boolean;
  error: string | null;
  onTurn: (payload: TurnPayload) => void;
  onStopTurn: () => void;
  onJudge: () => void;
  onUpdatePersona: (side: DebateSide, persona: PersonaProfile) => void;
  onRegenerate: (side: DebateSide) => void;
  regenPending: boolean;
  onCoach: (statementId: string) => void;
  coachPending: boolean;
  coachError: string | null;
}

export function DebateBoard({
  session,
  isPending,
  turnPending,
  error,
  onTurn,
  onStopTurn,
  onJudge,
  onUpdatePersona,
  onRegenerate,
  regenPending,
  onCoach,
  coachPending,
  coachError,
}: DebateBoardProps) {
  const userSide = session.userSide ?? "both";
  const statements = session.statements ?? [];
  const lastSide = statements.at(-1)?.side ?? null;
  const lastTyped = [...statements].reverse().find((item) => item.source === "typed") ?? null;
  // Judging needs at least one statement from each side.
  const canJudge = session.proTranscript.trim().length > 0 && session.conTranscript.trim().length > 0;
  const sides: DebateSide[] = userSide === "both" ? ["pro", "con"] : [userSide === "pro" ? "con" : "pro"];
  const names = sides.map((side) => (side === "pro" ? session.proPersona : session.conPersona).persona_name);
  const question = !session.complete ? session.lastTurn?.closing_question : undefined;

  // Phones: the composer is below the chat, so a reply can start above the screen. Bring the chat back.
  const chatRef = useRef<HTMLDivElement>(null);
  const wasPending = useRef(turnPending);
  useEffect(() => {
    const finished = wasPending.current && !turnPending;
    wasPending.current = turnPending;
    const card = chatRef.current;
    if (!finished || !card || !window.matchMedia("(max-width: 639.98px)").matches) return;
    if (card.getBoundingClientRect().top >= 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [turnPending]);

  // In the header from sm up; on phones below the chat, within thumb reach.
  const judgeControl = (hintId: string, className: string) => (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        className="h-11 gap-1.5 max-sm:w-full sm:h-11 lg:h-8"
        disabled={isPending || !canJudge}
        aria-describedby={canJudge ? undefined : hintId}
        onClick={() => {
          if (window.confirm(`End the debate on "${session.topic}" and get the verdict? You cannot add more after this.`)) {
            onJudge();
          }
        }}
      >
        <Gavel className="h-4 w-4" aria-hidden />
        End &amp; judge
      </Button>
      {!canJudge && (
        <p id={hintId} className="text-xs text-muted-foreground">
          Needs one argument from each side.
        </p>
      )}
    </div>
  );

  const transcriptText = () => {
    const { verdict } = session;
    return [
      `# Debate: ${session.topic}`,
      `For: ${session.proPersona.persona_name}. Against: ${session.conPersona.persona_name}.`,
      ...session.log.map((message) => message.content),
      verdict
        ? [
            `## Verdict: ${verdictTitle(verdict, userSide)}`,
            `For ${verdict.pro_score} – ${verdict.con_score} Against`,
            verdict.reasoning,
            `**Strongest (${SIDE_NAME[verdict.strongest_argument.side]}):** ${verdict.strongest_argument.claim}`,
            `**Weakest (${SIDE_NAME[verdict.weakest_argument.side]}):** ${verdict.weakest_argument.claim}`,
            verdict.judge_comments,
          ].join("\n\n")
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-xs text-muted-foreground">
            {userSide === "both" ? "You run both sides" : `You argue ${SIDE_NAME[userSide]}`}
          </p>
          <h2 className="break-words text-base font-semibold">{session.topic}</h2>
        </div>
        {!session.complete && judgeControl("debate_judge_hint", "flex flex-col items-end gap-1 max-sm:hidden")}
      </div>

      {session.verdict && <DebateVerdict verdict={session.verdict} userSide={userSide} />}

      <details className="rounded-xl border bg-card">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Users className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0 break-words">
            {userSide === "both" ? "Debaters" : "Your opponent"}: {names.join(" vs ")}
          </span>
          <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground">View or edit</span>
        </summary>
        <div className={sides.length > 1 ? "grid gap-3 p-3 pt-0 xl:grid-cols-2" : "p-3 pt-0"}>
          {sides.map((side) => (
            <PersonaCard
              key={side}
              side={side}
              persona={side === "pro" ? session.proPersona : session.conPersona}
              regenPending={regenPending}
              onSave={(persona) => onUpdatePersona(side, persona)}
              onRegenerate={() => onRegenerate(side)}
            />
          ))}
        </div>
      </details>

      <Card ref={chatRef} className="max-sm:scroll-mt-[var(--sticky-top,var(--navbar-height,4rem))]">
        <CardContent className="p-0">
          <ChatTranscript className="max-sm:h-[min(50dvh,24rem)]" messages={session.log} isPending={turnPending} emptyDescription="Make the opening argument." />
          {question && userSide !== "both" && lastSide !== userSide && (
            <div className="flex gap-2 border-t bg-primary/5 p-3 text-sm">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <p className="text-xs font-medium text-primary">Your opponent asks</p>
                <MarkdownContent content={question} listen={false} className="text-sm" />
              </div>
            </div>
          )}
          {!session.complete && (
            <DebateComposer
              userSide={userSide}
              lastSide={lastSide}
              isPending={isPending}
              turnPending={turnPending}
              error={error}
              onTurn={onTurn}
              onStop={onStopTurn}
            />
          )}
        </CardContent>
      </Card>

      {!session.complete && judgeControl("debate_judge_hint_phone", "flex flex-col items-center gap-1 sm:hidden")}

      {lastTyped && (
        <CoachCard
          statement={lastTyped}
          disabled={isPending}
          pending={coachPending}
          error={coachError}
          onCoach={onCoach}
        />
      )}

      {statements.length > 0 && <ResultActions filename={`debate-${session.topic}`} getText={transcriptText} />}
    </div>
  );
}
