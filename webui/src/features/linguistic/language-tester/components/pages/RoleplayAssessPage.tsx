// src/features/linguistic/language-tester/components/pages/RoleplayAssessPage.tsx
/**
 * Language Tester (Roleplay) tool page: a multi-turn conversation with a
 * character that coaches you. Each turn returns grammatical critique, a
 * fluency score, and suggested strategies alongside the AI's in-character line.
 */
"use client";

import { useCallback, useState, useTransition } from "react";
import { Bot } from "lucide-react";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ChatHeaderActions } from "@/features/linguistic/components/ChatHeaderActions";
import { ChatSurface } from "@/features/linguistic/components/ChatSurface";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { InputField } from "@/features/learning/explainer/components/fields";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { roleplayAssessAction } from "../../actions/roleplay";
import type { CefrLevel, RoleplayAssessUiMessage } from "../../types";
import { RoleplayAssessTranscript } from "../chat/RoleplayAssessTranscript";
import { cefrLevelOptions } from "../../lib/options";

const SETTINGS_KEY = "linguistic.language-tester.roleplay.settings.v1";
const HISTORY_KEY = "linguistic.language-tester.roleplay.history.v1";
const DRAFT_KEY = "linguistic.language-tester.roleplay.draft.v1";

interface RoleplaySettings {
  target_language: string;
  level: CefrLevel;
  scenario: string;
  user_persona: string;
  seed: string;
}

const DEFAULT_SETTINGS: RoleplaySettings = {
  target_language: "French",
  level: "B1",
  scenario: "Ordering food at a busy Parisian café",
  user_persona: "A hungry tourist in a hurry",
  seed: "",
};

export function RoleplayAssessPage() {
  const settings = usePersistedState<RoleplaySettings>({
    key: SETTINGS_KEY,
    initialValue: DEFAULT_SETTINGS,
  });
  const history = usePersistedState<RoleplayAssessUiMessage[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });
  const draft = usePersistedState<string>({
    key: DRAFT_KEY,
    initialValue: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSend = useCallback(() => {
    const userInput = draft.value.trim();
    if (!userInput || isPending) return;
    if (!settings.value.target_language.trim() || !settings.value.scenario.trim()) {
      setError("Set both a target language and a scenario before starting.");
      return;
    }

    const seed = settings.value.seed.trim() || `roleplay_${Date.now()}`;
    if (!settings.value.seed.trim()) {
      settings.setValue((current) => ({ ...current, seed }));
    }

    const userMessage: RoleplayAssessUiMessage = { role: "user", content: userInput };
    const historyWithUser = [...history.value, userMessage];
    history.setValue(historyWithUser);
    draft.setValue("");
    setError(null);

    startTransition(async () => {
      try {
        const response = await roleplayAssessAction({
          target_language: settings.value.target_language.trim(),
          level: settings.value.level,
          scenario: settings.value.scenario.trim(),
          user_persona: settings.value.user_persona.trim(),
          seed,
          chat_history: historyWithUser.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          user_latest_response: userInput,
        });
        const assistantMessage: RoleplayAssessUiMessage = {
          role: "assistant",
          content: response.ai_character_response,
          feedback: {
            linguistic_critique: response.linguistic_critique,
            fluency_score: response.fluency_score,
            suggested_strategies: response.suggested_strategies,
            is_goal_achieved: response.is_goal_achieved,
          },
        };
        history.setValue((current) => [...current, assistantMessage]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong. Please try again."
        );
      }
    });
  }, [draft, history, isPending, settings]);

  const handleNewConversation = useCallback(() => {
    history.setValue([]);
    draft.setValue("");
    setError(null);
  }, [history, draft]);

  return (
    <ExplainerPageShell
      title="Roleplay Coach"
      description="Converse with a character in your target language. Every line you deliver gets grammar feedback, a fluency score, and suggested strategies."
      hasResult={history.value.length > 0}
      headerAction={
        <ChatHeaderActions
          newLabel="New roleplay"
          status={history.status}
          hasMessages={history.value.length > 0}
          disabled={isPending}
          onNew={handleNewConversation}
        />
      }
      form={
        <div className="space-y-4">
          <InputField
            className="h-11 md:h-8"
            label="Target Language"
            htmlFor="target_language"
            placeholder="e.g. French"
            value={settings.value.target_language}
            onChange={(event) =>
              settings.setValue((current) => ({
                ...current,
                target_language: event.target.value,
              }))
            }
            disabled={isPending}
          />
          <div className="space-y-1.5">
            <Label htmlFor="level" className="text-sm font-medium">
              Level
            </Label>
            <Select
              value={settings.value.level}
              onValueChange={(value) =>
                settings.setValue((current) => ({
                  ...current,
                  level: value as CefrLevel,
                }))
              }
              disabled={isPending}
            >
              <SelectTrigger id="level" className="h-11 w-full md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8">
                <SelectValue placeholder="Select a level" />
              </SelectTrigger>
              <SelectContent>
                {cefrLevelOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <InputField
            className="h-11 md:h-8"
            label="Scenario"
            htmlFor="scenario"
            placeholder="e.g. Ordering food at a busy Parisian café"
            value={settings.value.scenario}
            onChange={(event) =>
              settings.setValue((current) => ({ ...current, scenario: event.target.value }))
            }
            disabled={isPending}
          />
          <OptionalFields label="More options (your persona, seed)">
          <InputField
            className="h-11 md:h-8"
            label="Your Persona"
            htmlFor="user_persona"
            placeholder="e.g. A hungry tourist in a hurry"
            value={settings.value.user_persona}
            onChange={(event) =>
              settings.setValue((current) => ({
                ...current,
                user_persona: event.target.value,
              }))
            }
            disabled={isPending}
          />
          <InputField
            className="h-11 md:h-8"
            label="Seed (Character)"
            htmlFor="seed"
            placeholder="Leave blank to auto-generate"
            hint="Determines the AI character's personality; kept stable across turns."
            value={settings.value.seed}
            onChange={(event) =>
              settings.setValue((current) => ({ ...current, seed: event.target.value }))
            }
            disabled={isPending}
          />
          </OptionalFields>
        </div>
      }
      result={
        <ChatSurface
          icon={Bot}
          emptyTitle="Start the roleplay"
          emptyHint="Set a language and scenario, then deliver your first line below."
          hasMessages={history.value.length > 0}
          transcript={<RoleplayAssessTranscript messages={history.value} isPending={isPending} />}
          pending={isPending}
          error={error}
          value={draft.value}
          onChange={draft.setValue}
          onSubmit={handleSend}
          placeholder="Deliver your next line…"
        />
      }
    />
  );
}
