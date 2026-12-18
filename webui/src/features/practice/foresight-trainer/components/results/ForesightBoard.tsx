// src/features/practice/foresight-trainer/components/results/ForesightBoard.tsx
/**
 * The in-progress Foresight Trainer board: scene transcript, decision options,
 * custom choice, and reasoning before committing to a decision.
 */
"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { Loader2, Timer, Flag, RotateCcw } from "lucide-react";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { cn } from "@/lib/utils";
import type { ForesightSession } from "../../types";

interface ForesightBoardProps {
  session: ForesightSession;
  isPending: boolean;
  error: string | null;
  onDecide: (choice: string, reasoning: string) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

const riskTone: Record<string, string> = {
  low: "text-emerald-600 dark:text-emerald-400",
  medium: "text-amber-600 dark:text-amber-400",
  high: "text-rose-600 dark:text-rose-400",
};

export function ForesightBoard({ session, isPending, error, onDecide }: ForesightBoardProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [customChoice, setCustomChoice] = useState("");
  const [reasoning, setReasoning] = useState("");

  const complete = session.scenarioComplete;
  const customSelected = selected === "__custom__";
  const choice = customSelected ? customChoice.trim() : (selected ?? "");
  const canSubmit = choice.length > 0 && reasoning.trim().length > 0 && !isPending;

  const submit = () => {
    if (!canSubmit) return;
    onDecide(choice, reasoning.trim());
    setReasoning("");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="rounded-full border border-border px-2.5 py-0.5 font-medium">
            Scene {session.sceneNumber} / {session.maxScenes}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 font-medium capitalize">
            {session.theme}
          </span>
        </div>
        <span className="text-sm font-medium">
          Decisions made: {session.decisionHistory.length}
        </span>
      </div>

      {complete && session.progressReport && (
        <div role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
          <p className="font-semibold">
            Scenario complete — you finished as the {session.progressReport.archetype} (
            {session.progressReport.skill_assessment})
          </p>
          <p className="mt-1 text-muted-foreground">{session.progressReport.recommended_focus}</p>
          <ListenButton text={session.progressReport.recommended_focus} label="coaching focus" />
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          <ChatTranscript
            messages={session.log}
            isPending={isPending}
            emptyDescription="Scene narratives, decisions, and coaching will appear here."
          />

          {!complete && (
            <div className="space-y-4 border-t p-4">
              {session.currentScene.time_pressure && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                  <Timer className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{session.currentScene.time_pressure}</span>
                </div>
              )}

              <div>
                <p className="mb-2 text-sm font-medium">{session.currentScene.decision_point}</p>
                <div className="space-y-2">
                  {session.options.map((option, index) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSelected(option.id)}
                      disabled={isPending}
                      className={cn(
                        "min-h-11 w-full rounded-lg border p-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                        selected === option.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50",
                        isPending && "pointer-events-none opacity-60"
                      )}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                        <div className="min-w-0">
                          <p className="font-medium">
                            <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                              {OPTION_LETTERS[index]}
                            </span>
                            {option.title}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">{option.description}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Tradeoff: {option.hidden_tradeoff}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-x-3 gap-y-1 text-xs sm:flex-col sm:items-end sm:gap-1">
                          <span className="capitalize text-muted-foreground">
                            {option.approach_type}
                          </span>
                          <span className={cn("font-medium", riskTone[option.risk_level] ?? "")}>
                            {option.risk_level} risk
                          </span>
                          <span className="text-muted-foreground">{option.time_cost}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setSelected("__custom__")}
                    disabled={isPending}
                    className={cn(
                      "min-h-11 w-full rounded-lg border border-dashed p-2.5 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      customSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/50"
                    )}
                  >
                    Write your own option instead
                  </button>
                  {customSelected && (
                    <VoiceTextarea
                      value={customChoice}
                      onChange={(event) => setCustomChoice(event.target.value)}
                      aria-label="Your own option"
                  placeholder={session.customOptionPrompt}
                      disabled={isPending}
                      wrapperClassName="mt-2"
                      className="min-h-16 resize-none bg-transparent"
                    />
                  )}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-sm font-medium">
                  Your reasoning (the AI will evaluate this)
                </p>
                <VoiceTextarea
                  value={reasoning}
                  onChange={(event) => setReasoning(event.target.value)}
                  aria-label="Your reasoning"
                  placeholder="Walk through your trade-offs: who is affected, what could backfire, what are the second-order effects?"
                  disabled={isPending}
                  className="min-h-24 resize-none bg-transparent"
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button type="button" onClick={submit} disabled={!canSubmit} className="h-11 w-full gap-1.5 sm:h-8 sm:w-auto">
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Flag className="h-4 w-4" />
                  )}
                  Commit to this decision
                </Button>
                {!isPending && session.decisionHistory.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {session.maxScenes - session.sceneNumber} scene
                    {session.maxScenes - session.sceneNumber === 1 ? "" : "s"} remaining
                  </span>
                )}
              </div>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>
          )}

          {complete && (
            <div className="flex flex-wrap items-center gap-2 border-t p-4">
              <ResultActions
                filename="foresight-scenario"
                getText={() =>
                  [
                    `# Foresight scenario — ${session.theme}`,
                    session.progressReport
                      ? `**Archetype:** ${session.progressReport.archetype} (${session.progressReport.skill_assessment})\n\n**Recommended focus:** ${session.progressReport.recommended_focus}`
                      : "",
                    ...session.log.map((m) => `**${m.role === "user" ? "You" : "Coach"}:** ${m.content}`),
                  ]
                    .filter(Boolean)
                    .join("\n\n")
                }
              />
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-1.5 sm:h-8"
                onClick={() => {
                  setSelected(null);
                  setCustomChoice("");
                  setReasoning("");
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Review the transcript
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
