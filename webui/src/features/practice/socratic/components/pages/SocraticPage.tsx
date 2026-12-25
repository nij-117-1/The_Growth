// src/features/practice/socratic/components/pages/SocraticPage.tsx
/**
 * Socratic Challenger page. The learner states a claim, picks a focus (challenge,
 * both sides, or assumptions) and a confidence level, and the challenger replies
 * with a fallacy check, a hidden assumption, the strongest counterargument, a
 * both-sides view, and one probing question. "Wrap up" adds a fair summary of
 * the whole discussion to the chat.
 */
"use client";

import { useState } from "react";
import { MessagesSquare, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { ChatComposer } from "@/features/practice/components/chat/ChatComposer";
import type { PracticeChatMessage } from "@/features/practice/components/chat/types";
import { unwrapAction } from "@/lib/action-result";
import { challengeStatementAction } from "../../actions/challenge";
import { synthesizeDiscussionAction } from "../../actions/synthesize";
import { confidenceLevelOptions, focusOptions } from "../../lib/options";
import { formatChallenge, formatSynthesis, toHistory } from "../../lib/format";
import type { SocraticChallenge, SocraticFocus, SocraticSynthesis } from "../../types";

const HISTORY_KEY = "practice.socratic.messages.v2";
const CONFIDENCE_KEY = "practice.socratic.confidence.v1";
const FOCUS_KEY = "practice.socratic.focus.v1";

const CONFIDENCE_VALUES = confidenceLevelOptions.map((option) => option.value);
const FOCUS_VALUES = focusOptions.map((option) => option.value);

function sanitizeConfidence(value: string): string {
  return CONFIDENCE_VALUES.includes(value) ? value : "medium";
}

function sanitizeFocus(value: string): SocraticFocus {
  return (FOCUS_VALUES as string[]).includes(value) ? (value as SocraticFocus) : "both-sides";
}

interface ChallengeRequest {
  statement: string;
  history: string[];
  confidence: string;
  focus: SocraticFocus;
}

export function SocraticPage() {
  const messages = usePersistedState<PracticeChatMessage[]>({ key: HISTORY_KEY, initialValue: [] });
  const confidence = usePersistedState<string>({ key: CONFIDENCE_KEY, initialValue: "medium" });
  const focus = usePersistedState<string>({ key: FOCUS_KEY, initialValue: "both-sides" });
  const [statement, setStatement] = useState("");

  const challenge = useToolRequest<ChallengeRequest, SocraticChallenge>({
    run: async ({ statement: userStatement, history, confidence: level, focus: mode }) =>
      unwrapAction(
        await challengeStatementAction({
          conversation_history: history,
          user_statement: userStatement,
          confidence_level: sanitizeConfidence(level) as "low" | "medium" | "high" | "certain",
          focus: mode,
        }),
      ),
    onSuccess: (result) => {
      messages.setValue([...messages.value, { role: "assistant", content: formatChallenge(result) }]);
    },
  });

  const wrapUp = useToolRequest<{ history: string[]; confidence: string }, SocraticSynthesis>({
    run: async ({ history, confidence: level }) =>
      unwrapAction(
        await synthesizeDiscussionAction({
          conversation_history: history,
          confidence_level: sanitizeConfidence(level) as "low" | "medium" | "high" | "certain",
        }),
      ),
    onSuccess: (result) => {
      messages.setValue([
        ...messages.value,
        { role: "assistant", content: `### Wrap-up\n\n${formatSynthesis(result)}` },
      ]);
    },
  });

  const busy = challenge.isPending || wrapUp.isPending;
  const error = challenge.error ?? wrapUp.error;
  const hasUserTurn = messages.value.some((message) => message.role === "user");
  const selectedFocus = sanitizeFocus(focus.value);
  const focusHint = focusOptions.find((option) => option.value === selectedFocus)?.hint;

  const submit = () => {
    const text = statement.trim();
    if (!text || busy) return;
    const history = toHistory(messages.value);
    messages.setValue([...messages.value, { role: "user", content: text }]);
    challenge.execute({
      statement: text,
      history,
      confidence: confidence.value,
      focus: selectedFocus,
    });
    setStatement("");
  };

  const finish = () => {
    if (!hasUserTurn || busy) return;
    wrapUp.execute({ history: toHistory(messages.value), confidence: confidence.value });
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      {/* The session switcher lives in the navbar. */}
      <SessionBar />
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Socratic Challenger</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            State a belief and let the challenger stress-test it. Pick how it should push, then wrap up
            to see a fair summary of the discussion.
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:w-auto sm:grid-cols-2">
          <div className="space-y-1.5 sm:w-52">
            <Label htmlFor="socratic_focus" className="text-sm font-medium">
              Focus
            </Label>
            <Select value={selectedFocus} onValueChange={(value) => focus.setValue(value)}>
              <SelectTrigger id="socratic_focus" className="w-full">
                <SelectValue placeholder="Select focus" />
              </SelectTrigger>
              <SelectContent>
                {focusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:w-40">
            <Label htmlFor="socratic_confidence" className="text-sm font-medium">
              Your confidence
            </Label>
            <Select
              value={sanitizeConfidence(confidence.value)}
              onValueChange={(value) => confidence.setValue(value)}
            >
              <SelectTrigger id="socratic_confidence" className="w-full">
                <SelectValue placeholder="Select level" />
              </SelectTrigger>
              <SelectContent>
                {confidenceLevelOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>
      {focusHint && <p className="text-sm text-muted-foreground">{focusHint}</p>}

      <Card>
        <CardContent className="p-0 pb-0">
          <ChatTranscript
            messages={messages.value}
            isPending={busy}
            emptyDescription="State an opinion or belief and the challenger will interrogate it."
          />
          <ChatComposer
            value={statement}
            onChange={setStatement}
            onSubmit={submit}
            isPending={busy}
            placeholder="State your claim or rebuttal…"
          />
        </CardContent>
      </Card>

      {messages.value.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ResultActions
            getText={() =>
              messages.value
                .map((m) => `**${m.role === "user" ? "You" : "Challenger"}:**\n\n${m.content}`)
                .join("\n\n---\n\n")
            }
            filename="socratic-discussion"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-1.5 sm:h-8"
              onClick={finish}
              disabled={!hasUserTurn || busy}
            >
              <Sparkles className="h-4 w-4" />
              {wrapUp.isPending ? "Summarising…" : "Wrap up discussion"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-11 sm:h-8"
              onClick={() => {
                if (!window.confirm("Clear this discussion? This cannot be undone.")) return;
                messages.setValue([]);
                setStatement("");
              }}
              disabled={busy}
            >
              <MessagesSquare className="mr-1.5 h-4 w-4" />
              Start a new discussion
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
    </div>
  );
}
