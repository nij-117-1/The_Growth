// src/features/linguistic/roleplay/components/pages/RoleplayPage.tsx
/**
 * Roleplay Chat page: a multi-turn conversation with a persona defined by a system prompt. Each
 * learner line gets coach feedback under the character's reply. The scenario can come from the
 * AI or from the built-in random list. Settings live in the left column, the conversation
 * (persisted to localStorage, passed back to the backend each turn) in the right.
 */
"use client";

import { newSeed } from "@/lib/seed";
import { useCallback, useState, useTransition } from "react";
import { Dices, Sparkles, Theater } from "lucide-react";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ChatHeaderActions } from "@/features/linguistic/components/ChatHeaderActions";
import { ChatSurface } from "@/features/linguistic/components/ChatSurface";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { Button } from "@/components/ui/button";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cefrLevelOptions } from "@/features/linguistic/language-tester/lib/options";
import type { CefrLevel } from "@/features/linguistic/language-tester/types";
import { roleplayChatAction } from "../../actions/chat";
import { roleplayScenarioAction } from "../../actions/scenario";
import { pickRandomScenario } from "../../lib/scenarios";
import type { RoleplayUiMessage } from "../../types";
import { RoleplayTranscript } from "../chat/RoleplayTranscript";

const SETTINGS_KEY = "linguistic.roleplay.settings.v1";
const HISTORY_KEY = "linguistic.roleplay.history.v1";
const DRAFT_KEY = "linguistic.roleplay.draft.v1";

interface RoleplaySettings {
  level: CefrLevel;
  system_prompt: string;
  seed: string;
  additional_instructions: string;
}

const DEFAULT_SETTINGS: RoleplaySettings = {
  level: "B1",
  system_prompt: "You are a grumpy Parisian waiter.",
  seed: "",
  additional_instructions: "Be sarcastic but helpful.",
};

export function RoleplayPage() {
  const settings = usePersistedState<RoleplaySettings>({
    key: SETTINGS_KEY,
    initialValue: DEFAULT_SETTINGS,
  });
  const history = usePersistedState<RoleplayUiMessage[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });
  const draft = usePersistedState<string>({
    key: DRAFT_KEY,
    initialValue: "",
  });

  const pair = useToolLanguagePair();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [scenarioHint, setScenarioHint] = useState("");
  const [scenarioTitle, setScenarioTitle] = useState<string | null>(null);
  const [scenarioError, setScenarioError] = useState<string | null>(null);
  const [isScenarioPending, startScenarioTransition] = useTransition();

  const applyScenario = useCallback(
    (title: string, systemPrompt: string) => {
      settings.setValue((current) => ({ ...current, system_prompt: systemPrompt }));
      setScenarioTitle(title);
      setScenarioError(null);
    },
    [settings],
  );

  const handleRandomScenario = useCallback(() => {
    const scenario = pickRandomScenario(scenarioTitle ?? undefined);
    applyScenario(scenario.title, scenario.systemPrompt);
  }, [applyScenario, scenarioTitle]);

  const handleGenerateScenario = useCallback(() => {
    if (isScenarioPending) return;
    startScenarioTransition(async () => {
      try {
        const scenario = await roleplayScenarioAction({ hint: scenarioHint.trim() });
        applyScenario(scenario.title, scenario.system_prompt);
      } catch (err) {
        setScenarioError(
          err instanceof Error ? err.message : "Could not generate a scenario. Please try again.",
        );
      }
    });
  }, [applyScenario, isScenarioPending, scenarioHint]);

  const handleSend = useCallback(() => {
    const userInput = draft.value.trim();
    if (!userInput || isPending) return;
    if (!settings.value.system_prompt.trim()) {
      setError("Set a system prompt (the persona) before starting the conversation.");
      return;
    }

    const seed = settings.value.seed.trim() || newSeed("session");
    if (!settings.value.seed.trim()) {
      settings.setValue((current) => ({ ...current, seed }));
    }

    const userMessage: RoleplayUiMessage = { role: "user", content: userInput };
    const historyWithUser = [...history.value, userMessage];
    history.setValue(historyWithUser);
    draft.setValue("");
    setError(null);

    startTransition(async () => {
      try {
        const response = await roleplayChatAction({
          system_prompt: settings.value.system_prompt.trim(),
          history: historyWithUser.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          message: userInput,
          language: pair.targetLanguage,
          level: settings.value.level ?? DEFAULT_SETTINGS.level,
          seed,
          additional_instructions: settings.value.additional_instructions.trim(),
        });
        const assistantMessage: RoleplayUiMessage = {
          role: "assistant",
          content: response.response_message,
          feedback: response.feedback,
        };
        history.setValue((current) => [...current, assistantMessage]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong. Please try again."
        );
      }
    });
  }, [draft, history, isPending, settings, pair.targetLanguage]);

  const handleNewConversation = useCallback(() => {
    history.setValue([]);
    draft.setValue("");
    setError(null);
  }, [history, draft]);

  return (
    <ExplainerPageShell
      title="Roleplay Chat"
      description="Step into a scene with any persona you describe. The character stays in role, and a coach comments on each of your lines."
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
          <div className="space-y-3 rounded-lg border border-border bg-card p-3">
            <div>
              <p className="text-sm font-medium">Scenario</p>
              <p className="text-xs text-muted-foreground">
                Fill the persona below with an AI scenario or a random one.
              </p>
            </div>
            <InputField
              className="h-11 md:h-8"
              label="Scenario idea (optional)"
              htmlFor="scenario_hint"
              placeholder="e.g. a train station lost-luggage office"
              hint="The AI builds the scene around this idea."
              value={scenarioHint}
              onChange={(event) => setScenarioHint(event.target.value)}
              disabled={isScenarioPending || isPending}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 md:h-8"
                onClick={handleGenerateScenario}
                disabled={isScenarioPending || isPending}
              >
                <Sparkles aria-hidden="true" />
                {isScenarioPending ? "Generating…" : "Generate with AI"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 md:h-8"
                onClick={handleRandomScenario}
                disabled={isScenarioPending || isPending}
              >
                <Dices aria-hidden="true" />
                Random scenario
              </Button>
            </div>
            {scenarioTitle && !scenarioError && (
              <p role="status" className="text-xs text-muted-foreground">
                Loaded “{scenarioTitle}”.
                {history.value.length > 0 ? " Press New roleplay to start it fresh." : ""}
              </p>
            )}
            {scenarioError && (
              <p role="alert" className="text-xs text-destructive">
                {scenarioError}
              </p>
            )}
          </div>
          <TextareaField
            label="System Prompt"
            htmlFor="system_prompt"
            placeholder="e.g. You are a grumpy Parisian waiter."
            hint="The persona the chatbot will embody."
            value={settings.value.system_prompt}
            onChange={(event) =>
              settings.setValue((current) => ({
                ...current,
                system_prompt: event.target.value,
              }))
            }
            disabled={isPending}
          />
          <ToolLanguagePair />
          <div className="space-y-1.5">
            <Label htmlFor="level" className="text-sm font-medium">
              Level
            </Label>
            <Select
              value={settings.value.level ?? DEFAULT_SETTINGS.level}
              onValueChange={(value) =>
                settings.setValue((current) => ({ ...current, level: value as CefrLevel }))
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
          <OptionalFields label="More options (instructions, seed)">
          <TextareaField
            label="Additional Instructions"
            htmlFor="additional_instructions"
            placeholder="e.g. Be sarcastic but helpful."
            hint="Constraints for each turn."
            value={settings.value.additional_instructions}
            onChange={(event) =>
              settings.setValue((current) => ({
                ...current,
                additional_instructions: event.target.value,
              }))
            }
            disabled={isPending}
          />
          <InputField
            className="h-11 md:h-8"
            label="Session Seed"
            htmlFor="seed"
            placeholder="Leave blank to auto-generate"
            hint="Keeps the character consistent across turns."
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
          icon={Theater}
          emptyTitle="Start the scene"
          emptyHint="Describe a persona or pick a scenario on the left, then type your first message below."
          hasMessages={history.value.length > 0}
          transcript={<RoleplayTranscript messages={history.value} isPending={isPending} />}
          pending={isPending}
          error={error}
          value={draft.value}
          onChange={draft.setValue}
          onSubmit={handleSend}
          placeholder="Say something in character…"
        />
      }
    />
  );
}
