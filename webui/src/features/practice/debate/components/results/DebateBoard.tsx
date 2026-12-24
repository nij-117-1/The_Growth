// src/features/practice/debate/components/results/DebateBoard.tsx
/**
 * The in-progress debate board: editable Pro and Con persona cards, the chat of statements, a turn
 * composer (pick a side, then type the statement yourself or generate it with AI, with a length
 * choice), notes on the last AI turn (outside the chat), and an end-and-judge flow.
 */
"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VoiceInput, VoiceTextarea, ListenButton } from "@/features/voice";
import { Loader2, Gavel, Crosshair, GraduationCap, Pencil, Wand2 } from "lucide-react";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { MarkdownContent } from "@/components/ui/markdown-content";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  DebateSession,
  DebateSide,
  PersonaProfile,
  StatementLength,
  TurnMode,
  TurnPayload,
  TurnStrategy,
} from "../../types";
import { statementLengthOptions, strategyOptions } from "../../lib/options";
import { DebateVerdict } from "./DebateVerdict";
import { PersonaCard } from "./PersonaCard";

interface DebateBoardProps {
  session: DebateSession;
  isPending: boolean;
  error: string | null;
  onTurn: (payload: TurnPayload) => void;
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
  error,
  onTurn,
  onJudge,
  onUpdatePersona,
  onRegenerate,
  regenPending,
  onCoach,
  coachPending,
  coachError,
}: DebateBoardProps) {
  const [side, setSide] = useState<DebateSide>("pro");
  const [mode, setMode] = useState<TurnMode>("type");
  const [text, setText] = useState("");
  const [strategy, setStrategy] = useState<TurnStrategy>("counter");
  const [length, setLength] = useState<StatementLength>("auto");
  const [evidence, setEvidence] = useState("");

  const sideLabel = side === "pro" ? "Pro" : "Con";
  const canSubmit = !isPending && (mode === "ai" || text.trim().length > 0);
  // Judging needs at least one statement from each side.
  const canJudge = session.proTranscript.trim().length > 0 && session.conTranscript.trim().length > 0;
  const lastTyped = [...(session.statements ?? [])].reverse().find((item) => item.source === "typed") ?? null;

  const transcriptText = () =>
    [
      `# Debate: ${session.topic}`,
      `Pro: ${session.proPersona.persona_name}. Con: ${session.conPersona.persona_name}.`,
      ...session.log.map((message) => message.content),
      session.verdict
        ? `## Verdict\n${session.verdict.winner === "tie" ? "Tie" : `${session.verdict.winner === "pro" ? "Pro" : "Con"} wins`} (Pro ${session.verdict.pro_score} – ${session.verdict.con_score} Con)\n\n${session.verdict.reasoning}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");

  // Typed statements are added at once, so the box is cleared. An AI turn can fail, so its
  // direction and evidence stay in the fields until the user changes them.
  const submit = () => {
    if (!canSubmit) return;
    onTurn({ side, mode, text: text.trim(), strategy, evidence: evidence.trim(), length });
    if (mode === "type") setText("");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <Badge variant="outline">Debating</Badge>
          <span className="font-medium">{session.topic}</span>
        </div>
        {!session.complete && (
          <div className="flex flex-col items-end gap-1">
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-1.5 sm:h-8"
              disabled={isPending || !canJudge}
              aria-describedby={canJudge ? undefined : "debate_judge_hint"}
              onClick={() => {
                if (
                  window.confirm(
                    `End the debate on "${session.topic}" and ask the judge for a verdict? You will not be able to add more statements.`
                  )
                ) {
                  onJudge();
                }
              }}
            >
              <Gavel className="h-4 w-4" />
              End &amp; judge
            </Button>
            {!canJudge && (
              <p id="debate_judge_hint" className="text-xs text-muted-foreground">
                Add a statement for each side to judge.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <PersonaCard
          side="pro"
          persona={session.proPersona}
          topic={session.topic}
          regenPending={regenPending}
          onSave={(persona) => onUpdatePersona("pro", persona)}
          onRegenerate={() => onRegenerate("pro")}
        />
        <PersonaCard
          side="con"
          persona={session.conPersona}
          topic={session.topic}
          regenPending={regenPending}
          onSave={(persona) => onUpdatePersona("con", persona)}
          onRegenerate={() => onRegenerate("con")}
        />
      </div>

      {session.verdict && <DebateVerdict verdict={session.verdict} />}

      <Card>
        <CardContent className="p-0">
          <ChatTranscript
            messages={session.log}
            isPending={isPending}
            emptyDescription="Pick a side and add the opening statement."
          />

          {!session.complete && (
            <div className="space-y-3 border-t p-3">
              <div className="flex flex-wrap items-center gap-2">
                <div role="group" aria-label="Side" className="inline-flex items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5">
                  {(["pro", "con"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={side === option}
                      onClick={() => setSide(option)}
                      className={cn(
                        "min-h-11 rounded-md px-4 py-1 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-0 sm:px-3",
                        side === option
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {option === "pro" ? "Pro" : "Con"}
                    </button>
                  ))}
                </div>
                <div role="group" aria-label="Statement source" className="inline-flex items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5">
                  <button
                    type="button"
                    aria-pressed={mode === "type"}
                    onClick={() => setMode("type")}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1 rounded-md px-3 py-1 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-0",
                      mode === "type"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Type
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "ai"}
                    onClick={() => setMode("ai")}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1 rounded-md px-3 py-1 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-0",
                      mode === "ai"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Generate with AI
                  </button>
                </div>
              </div>

              {mode === "ai" && (
                <div className="flex items-end gap-2">
                  <VoiceInput
                    value={evidence}
                    onChange={(event) => setEvidence(event.target.value)}
                    placeholder="Optional evidence / facts to anchor this turn"
                    aria-label="Evidence for this turn"
                    disabled={isPending}
                    wrapperClassName="flex-1"
                    className="h-11 w-full bg-transparent sm:h-8"
                  />
                </div>
              )}

              <VoiceTextarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={
                  mode === "ai"
                    ? `Optional direction for the ${sideLabel} AI (e.g. "attack the cost argument")…`
                    : `Write the ${sideLabel} statement…`
                }
                disabled={isPending}
                aria-label={`${sideLabel} statement`}
                className="min-h-24 resize-none bg-transparent"
              />

              <div className="flex flex-wrap items-center gap-2">
                {mode === "ai" && (
                  <>
                    <div className="w-full sm:w-44">
                      <Select
                        value={strategy}
                        onValueChange={(value) => setStrategy(value as TurnStrategy)}
                        disabled={isPending}
                      >
                        <SelectTrigger id="debate_strategy" className="h-11 w-full sm:h-8" aria-label="Strategy">
                          <SelectValue placeholder="Strategy" />
                        </SelectTrigger>
                        <SelectContent>
                          {strategyOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-full sm:w-44">
                      <Select
                        value={length}
                        onValueChange={(value) => setLength(value as StatementLength)}
                        disabled={isPending}
                      >
                        <SelectTrigger id="debate_length" className="h-11 w-full sm:h-8" aria-label="Statement length">
                          <SelectValue placeholder="Length" />
                        </SelectTrigger>
                        <SelectContent>
                          {statementLengthOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
                <Button
                  type="button"
                  onClick={submit}
                  disabled={!canSubmit}
                  className="h-11 w-full gap-1.5 sm:h-8 sm:w-auto"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : mode === "ai" ? (
                    <Wand2 className="h-4 w-4" />
                  ) : (
                    <Gavel className="h-4 w-4" />
                  )}
                  {isPending
                    ? "Working…"
                    : mode === "ai"
                      ? `Generate ${sideLabel} statement`
                      : `Add ${sideLabel} statement`}
                </Button>
              </div>
              {mode === "ai" && (
                <p className="text-xs text-muted-foreground">
                  Sends the debate so far, this side&apos;s persona, and your direction and evidence to the AI model.
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <ResultActions filename={`debate-${session.topic}`} getText={transcriptText} />

      {lastTyped && (
        <Card>
          <CardContent className="space-y-3 p-4">
            {lastTyped.coach ? (
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold sm:min-h-0">
                  <GraduationCap className="h-4 w-4 text-primary" aria-hidden />
                  Coach notes on your last statement
                  <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground group-open:hidden">
                    {lastTyped.coach.rating}/5
                  </span>
                </summary>
                <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground">Strength</p>
                    <MarkdownContent content={lastTyped.coach.strength} listen={false} className="mt-0.5 text-sm" />
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground">Weakness</p>
                    <MarkdownContent content={lastTyped.coach.weakness} listen={false} className="mt-0.5 text-sm" />
                  </div>
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 sm:col-span-2">
                    <p className="text-xs font-medium text-primary">Try adding</p>
                    <MarkdownContent content={lastTyped.coach.suggestion} listen={false} className="mt-0.5 text-sm" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">Rating {lastTyped.coach.rating}/5 · AI-generated feedback</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 gap-1.5 sm:h-8"
                    onClick={() => onCoach(lastTyped.id)}
                    disabled={isPending || coachPending}
                  >
                    {coachPending ? "Coaching…" : "Coach again"}
                  </Button>
                </div>
              </details>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  <span className="font-medium">Want feedback on your last typed statement?</span>{" "}
                  <span className="text-xs text-muted-foreground">AI-generated coaching, saved with the debate.</span>
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 gap-1.5 sm:h-8"
                  onClick={() => onCoach(lastTyped.id)}
                  disabled={isPending || coachPending}
                >
                  <GraduationCap className="h-4 w-4" aria-hidden />
                  {coachPending ? "Coaching…" : "Coach my statement"}
                </Button>
              </div>
            )}
            {coachError && (
              <p role="alert" className="text-sm text-destructive">
                {coachError}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {session.lastTurn && !session.complete && (
        <Card>
          <CardContent className="p-4">
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold sm:min-h-0">
                <Crosshair className="h-4 w-4 text-primary" />
                Notes on the last AI turn
                <span className="ml-auto text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
              </summary>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs font-medium text-muted-foreground">Opponent analysis</p>
                  <MarkdownContent content={session.lastTurn.opponent_analysis} listen={false} className="mt-0.5 text-sm" />
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs font-medium text-muted-foreground">Core claim</p>
                  <MarkdownContent content={session.lastTurn.core_claim} listen={false} className="mt-0.5 text-sm" />
                </div>
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 sm:col-span-2">
                  <p className="text-xs font-medium text-primary">Closing question</p>
                  <MarkdownContent content={session.lastTurn.closing_question} listen={false} className="mt-0.5 text-sm" />
                </div>
              </div>
              <ListenButton
                text={[session.lastTurn.opponent_analysis, session.lastTurn.core_claim, session.lastTurn.closing_question].join(" ")}
                label="turn notes"
              />
            </details>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
