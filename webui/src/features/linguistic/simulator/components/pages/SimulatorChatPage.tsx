// src/features/linguistic/simulator/components/pages/SimulatorChatPage.tsx
/**
 * Simulator Chat page: a multi-turn conversation with a persona. Settings
 * (persona + scenario) live in the left column, the conversation (persisted to
 * localStorage, passed back to the backend each turn) in the right.
 */
"use client";

import { useCallback, useState, useTransition } from "react";
import { MessageCircle } from "lucide-react";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ChatHeaderActions } from "@/features/linguistic/components/ChatHeaderActions";
import { ChatSurface } from "@/features/linguistic/components/ChatSurface";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { simulatorChatAction } from "../../actions/chat";
import type { SimulatorUiChatMessage } from "../../types";
import { SimulatorChatTranscript } from "../chat/SimulatorChatTranscript";

const SETTINGS_KEY = "linguistic.simulator.chat.settings.v1";
const HISTORY_KEY = "linguistic.simulator.chat.history.v1";
const DRAFT_KEY = "linguistic.simulator.chat.draft.v1";

interface SimulatorChatSettings {
  persona: string;
  scenario: string;
}

const DEFAULT_SETTINGS: SimulatorChatSettings = {
  persona: "A pragmatic retired starship captain.",
  scenario: "Oxygen levels at 15%. Distress signal detected.",
};

export function SimulatorChatPage() {
  const settings = usePersistedState<SimulatorChatSettings>({
    key: SETTINGS_KEY,
    initialValue: DEFAULT_SETTINGS,
  });
  const history = usePersistedState<SimulatorUiChatMessage[]>({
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
    if (!settings.value.persona.trim() || !settings.value.scenario.trim()) {
      setError("Set both a persona and a scenario before starting the conversation.");
      return;
    }

    const userMessage: SimulatorUiChatMessage = {
      role: "user",
      content: userInput,
      thought: "",
    };
    const historyWithUser = [...history.value, userMessage];
    history.setValue(historyWithUser);
    draft.setValue("");
    setError(null);

    startTransition(async () => {
      try {
        const response = await simulatorChatAction({
          persona: settings.value.persona.trim(),
          scenario: settings.value.scenario.trim(),
          chat_history: historyWithUser.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          user_input: userInput,
        });
        const assistantMessage: SimulatorUiChatMessage = {
          role: "assistant",
          content: response.dialogue,
          thought: response.thought,
        };
        history.setValue((current) => [...current, assistantMessage]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong. Please try again."
        );
      }
    });
  }, [draft, history, isPending, settings.value]);

  const handleNewConversation = useCallback(() => {
    history.setValue([]);
    draft.setValue("");
    setError(null);
  }, [history, draft]);

  return (
    <ExplainerPageShell
      title="Simulator Chat"
      description="Hold a running, in-character conversation with a persona — the simulator keeps the scenario and every previous turn in mind."
      hasResult={history.value.length > 0}
      headerAction={
        <ChatHeaderActions
          newLabel="New simulation"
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
            label="Persona"
            htmlFor="persona"
            placeholder="e.g. A pragmatic retired starship captain."
            hint="The character the simulator will embody."
            value={settings.value.persona}
            onChange={(event) =>
              settings.setValue((current) => ({ ...current, persona: event.target.value }))
            }
            disabled={isPending}
          />
          <TextareaField
            label="Scenario"
            htmlFor="scenario"
            placeholder="e.g. Oxygen levels at 15%. Distress signal detected."
            hint="The setting the conversation takes place in."
            value={settings.value.scenario}
            onChange={(event) =>
              settings.setValue((current) => ({ ...current, scenario: event.target.value }))
            }
            disabled={isPending}
          />
        </div>
      }
      result={
        <ChatSurface
          icon={MessageCircle}
          emptyTitle="Start a conversation"
          emptyHint="Set a persona and scenario, then deliver your first line below."
          hasMessages={history.value.length > 0}
          transcript={<SimulatorChatTranscript messages={history.value} isPending={isPending} />}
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
