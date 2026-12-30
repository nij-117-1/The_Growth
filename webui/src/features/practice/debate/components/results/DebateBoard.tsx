// src/features/practice/debate/components/results/DebateBoard.tsx
/**
 * The debate as a chat that fills its space: a match header (topic, who is who, whose turn, judge
 * button), then one scroll with the opponent (folded), the exchange in rounds, coaching and the
 * verdict, and the composer as a footer.
 */
"use client";

import { Fragment, useEffect, useRef } from "react";
import { Gavel, HelpCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { cn } from "@/lib/utils";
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

  // A verdict arrives below the messages: bring its start into view. Only the transcript is scrolled;
  // scrollIntoView would also push the headers above it off the screen.
  const verdictRef = useRef<HTMLDivElement>(null);
  const judged = Boolean(session.verdict);
  useEffect(() => {
    const node = verdictRef.current;
    const viewport = node?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (!judged || !node || !viewport) return;
    viewport.scrollTo({ top: viewport.scrollTop + node.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 8 });
  }, [judged]);

  // The log is plain text. Match each entry to its statement to know who said it.
  // A round opens with the first statement either side makes in it.
  const turns: ({ side: DebateSide; speaker: string; text: string; round: number | null } | null)[] = [];
  const spoken = { pro: 0, con: 0 };
  let rounds = 0;
  let matched = 0;
  for (const message of session.log) {
    const statement = statements[matched];
    if (statement && message.content.endsWith(`\n\n${statement.text}`)) {
      matched += 1;
      const speaker = /^\*\*(.+?)\*\*\n\n/.exec(message.content)?.[1] ?? SIDE_NAME[statement.side];
      spoken[statement.side] += 1;
      const opensRound = spoken[statement.side] > rounds;
      if (opensRound) rounds = spoken[statement.side];
      turns.push({ side: statement.side, speaker, text: statement.text, round: opensRound ? rounds : null });
    } else {
      turns.push(null);
    }
  }

  const status = session.complete
    ? "Judged"
    : turnPending
      ? "Writing…"
      : userSide === "both"
        ? "Either side"
        : lastSide === userSide
          ? "Their turn"
          : "Your turn";
  const contenders = (["pro", "con"] as const).map((side) => ({
    side,
    who: side === userSide ? "You" : (side === "pro" ? session.proPersona : session.conPersona).persona_name,
    mine: userSide === "both" ? side === "pro" : side === userSide,
  }));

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
    <div data-bleed className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-border bg-card px-4 py-2 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <h2 className="line-clamp-2 min-w-0 basis-full break-words text-base font-semibold leading-snug sm:text-lg">
            {session.topic}
          </h2>
          <div className="flex min-w-0 flex-1 basis-48 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {contenders.map(({ side, who, mine }, index) => (
              <Fragment key={side}>
                {index > 0 && <span className="text-muted-foreground">vs</span>}
                <span className="flex min-w-0 items-center gap-1.5">
                  <span aria-hidden className={cn("size-2 shrink-0 rounded-full", mine ? "bg-primary" : "bg-muted-foreground")} />
                  <span className="max-w-40 truncate font-medium">{who}</span>
                  <span className="text-muted-foreground">{SIDE_NAME[side]}</span>
                </span>
              </Fragment>
            ))}
            <span
              role="status"
              className={cn(
                "rounded-full border px-2 py-0.5 font-medium",
                status === "Your turn" ? "border-primary/40 bg-primary/10 text-foreground" : "text-muted-foreground"
              )}
            >
              {status}
            </span>
          </div>
          {!session.complete && (
            <Button
              type="button"
              variant="outline"
              className="h-11 shrink-0 gap-1.5 sm:h-11 lg:h-9"
              disabled={isPending || !canJudge}
              title={canJudge ? "Get the judge's verdict" : "Needs one argument from each side."}
              aria-describedby={canJudge ? undefined : "debate_judge_hint"}
              onClick={() => {
                if (window.confirm(`End the debate on "${session.topic}" and get the verdict? The arguments are sent to the AI model to judge. You cannot add more after this.`)) {
                  onJudge();
                }
              }}
            >
              <Gavel className="h-4 w-4" aria-hidden />
              End &amp; judge
              {!canJudge && (
                <span id="debate_judge_hint" className="sr-only">
                  Needs one argument from each side.
                </span>
              )}
            </Button>
          )}
        </div>
      </div>

      <ChatTranscript
        className="h-auto min-h-0 flex-1 basis-0 [&_[data-slot=scroll-area-viewport]>div]:block!"
        contentClassName="mx-auto w-full max-w-3xl px-4 sm:px-6"
        messages={session.log}
        isPending={turnPending}
        emptyDescription="Make the opening argument."
        renderMessage={(message, index) => {
          const turn = turns[index];
          if (!turn) {
            return (
              <div className="rounded-xl border border-dashed border-border px-4 py-2 text-center text-muted-foreground">
                <MarkdownContent content={message.content} size="compact" listen={false} className="max-w-none text-sm" />
              </div>
            );
          }
          const mine = userSide === "both" ? turn.side === "pro" : turn.side === userSide;
          return (
            <>
              {turn.round !== null && (
                <div className="mb-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  <span aria-hidden className="h-px flex-1 bg-border" />
                  Round {turn.round}
                  <span aria-hidden className="h-px flex-1 bg-border" />
                </div>
              )}
              <article className={cn("flex", mine && "justify-end")}>
                <div
                  className={cn(
                    "min-w-0 max-w-[94%] rounded-2xl border px-4 pt-2 pb-3 sm:max-w-[82%]",
                    mine ? "rounded-tr-sm border-primary/30 bg-primary/10" : "rounded-tl-sm border-border bg-card"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 break-words text-xs font-semibold text-foreground/80">{turn.speaker}</p>
                    <ListenButton text={turn.text} label={`${turn.speaker} argument`} className="text-foreground/80" />
                  </div>
                  <MarkdownContent content={turn.text} size="compact" listen={false} layout="prose" className="max-w-none text-foreground [&_div]:leading-relaxed" />
                </div>
              </article>
            </>
          );
        }}
        header={
          <details className="mt-3 rounded-xl border bg-card">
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
        }
        footer={
          <div className="space-y-3 pb-3">
            {question && userSide !== "both" && lastSide !== userSide && (
              <div className="flex gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">Your opponent asks (AI-written)</p>
                  <MarkdownContent content={question} size="compact" listen={false} className="font-medium" />
                </div>
              </div>
            )}
            {session.verdict && (
              <div ref={verdictRef}>
                <DebateVerdict verdict={session.verdict} userSide={userSide} />
              </div>
            )}
            {(lastTyped || statements.length > 0) && (
              // Coaching and the transcript share one row until the coach's notes need the width.
              <div className="flex flex-wrap items-start justify-between gap-2">
                {lastTyped && (
                  <div className={lastTyped.coach ? "basis-full" : "min-w-0"}>
                    <CoachCard statement={lastTyped} disabled={isPending} pending={coachPending} error={coachError} onCoach={onCoach} />
                  </div>
                )}
                {statements.length > 0 && (
                  <div className="ml-auto">
                    <ResultActions filename={`debate-${session.topic}`} getText={transcriptText} />
                  </div>
                )}
              </div>
            )}
          </div>
        }
      />

      {!session.complete ? (
        <DebateComposer
          userSide={userSide}
          lastSide={lastSide}
          isPending={isPending}
          turnPending={turnPending}
          error={error}
          onTurn={onTurn}
          onStop={onStopTurn}
        />
      ) : (
        error && (
          <p role="alert" className="shrink-0 py-2 text-sm text-destructive">
            {error}
          </p>
        )
      )}
    </div>
  );
}
