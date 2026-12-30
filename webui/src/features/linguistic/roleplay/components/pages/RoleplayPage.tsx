// Adopted design (design-lab, 2026-12-30). Differs on purpose: on desktop the conversation is the
// main column and the scene settings sit in a side panel (not a form before the chat); the
// character and AI-writer fields are behind disclosures; a progress line is worked out from the
// coach notes, so the learner can see how the conversation is going.
/**
 * Roleplay Chat: practise a conversation with a character in the target language. Each learner
 * line gets coach feedback. The scene is chosen in the settings panel; the conversation is saved in
 * the active session and sent to the model each turn. Phones get a full-height chat with the
 * scene settings in a sheet (RoleplayPhoneView).
 */
"use client";

import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Check, Copy, Theater, Undo2 } from "lucide-react";
import { newSeed } from "@/lib/seed";
import { Button } from "@/components/ui/button";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { FeaturePage } from "@/features/common/components/feature-page";
import { PageHeader } from "@/features/common/components/page-header";
import { useIsPhone } from "@/hooks/usePhoneViewport";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { ChatHeaderActions } from "@/features/linguistic/components/ChatHeaderActions";
import { ChatSurface } from "@/features/linguistic/components/ChatSurface";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import type { CefrLevel } from "@/features/linguistic/language-tester/types";
import { roleplayChatAction } from "../../actions/chat";
import { listRoleplayRolesAction } from "../../actions/roles";
import { roleplayScenarioAction } from "../../actions/scenario";
import { pickRandomScenario, placeScene, RANDOM_SCENARIOS, type ScenarioPreset } from "../../lib/scenarios";
import { conversationProgress, progressLine } from "../../lib/progress";
import { chatToMarkdown, MESSAGE_MAX, roleKey, roleLabel } from "../../lib/scene";
import type { RoleplayUiMessage, RoleRecord } from "../../types";
import { RoleplayPhoneView } from "../chat/RoleplayPhoneView";
import { RoleplayTranscript } from "../chat/RoleplayTranscript";
import { SceneCard } from "../chat/SceneCard";
import { SceneForm } from "../chat/SceneForm";

const SETTINGS_KEY = "linguistic.roleplay.settings.v1";
const HISTORY_KEY = "linguistic.roleplay.history.v1";
const DRAFT_KEY = "linguistic.roleplay.draft.v1";
/** Must match the toolId used by ToolSessions on this page. */
const TOOL_ID = "linguistic.roleplay";

interface RoleplaySettings {
  level: CefrLevel;
  system_prompt: string;
  seed: string;
  additional_instructions: string;
  /** Name of the chosen scene. Empty after the persona text is edited by hand. */
  scene_title?: string;
}

const DEFAULT_SETTINGS: RoleplaySettings = {
  level: "B1",
  system_prompt: RANDOM_SCENARIOS[0].systemPrompt,
  seed: "",
  additional_instructions: "",
  scene_title: RANDOM_SCENARIOS[0].title,
};

const NO_MESSAGES: RoleplayUiMessage[] = [];

export function RoleplayPage() {
  const settings = usePersistedState<RoleplaySettings>({ key: SETTINGS_KEY, initialValue: DEFAULT_SETTINGS });
  const history = usePersistedState<RoleplayUiMessage[]>({ key: HISTORY_KEY, initialValue: NO_MESSAGES });
  const draft = usePersistedState<string>({ key: DRAFT_KEY, initialValue: "" });

  const pair = useToolLanguagePair();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [sceneStatus, setSceneStatus] = useState<string | null>(null);
  const [offered, setOffered] = useState<ScenarioPreset | null>(null);
  const [isGenerating, startGenerating] = useTransition();
  const [roles, setRoles] = useState<RoleRecord[] | null>(null);
  const [copied, setCopied] = useState(false);
  /** The chat that a scene change replaced, so it can be brought back. */
  const [replaced, setReplaced] = useState<{ settings: RoleplaySettings; messages: RoleplayUiMessage[] } | null>(null);

  const isPhone = useIsPhone();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [hint, setHint] = useState("");

  useFollowLevel("roleplay", settings.hydrated, (next) => settings.setValue((current) => ({ ...current, level: next })));

  const messages = history.value;
  const persona = settings.value.system_prompt;
  const level = settings.value.level ?? DEFAULT_SETTINGS.level;
  const title = settings.value.scene_title || "Your own scene";
  const busy = isPending || isGenerating;
  const chatLanguage = messages.find((message) => message.language)?.language;
  const reached = messages.some((message) => message.feedback?.is_goal_achieved);
  const hasUserLine = messages.some((message) => message.role === "user");

  /** Loads a scene. A running chat belongs to the old character, so it is set aside. */
  const applyScene = (sceneTitle: string, prompt: string) => {
    setSheetOpen(false);
    setOffered(null);
    if (prompt === persona) return;
    if (messages.length > 0) {
      setReplaced({ settings: settings.value, messages });
      history.setValue([]);
    }
    settings.setValue((current) => ({ ...current, system_prompt: prompt, scene_title: sceneTitle, seed: "" }));
    setError(null);
    setSceneError(null);
    setSceneStatus(`Loaded “${sceneTitle}”.`);
  };
  const applySceneRef = useRef(applyScene);
  /** A linked place never replaces a running chat by itself: it is offered instead. */
  const openPlace = (id: string) => {
    const scene = placeScene(id);
    if (!scene) return setSceneError("That place could not be found.");
    if (messages.length > 0 && scene.systemPrompt !== persona) setOffered(scene);
    else applyScene(scene.title, scene.systemPrompt);
  };
  const openPlaceRef = useRef(openPlace);
  useEffect(() => {
    applySceneRef.current = applyScene;
    openPlaceRef.current = openPlace;
  });

  const ready = settings.hydrated && history.hydrated;
  useEffect(() => {
    if (!ready) return;
    // Deferred, so the saved chat is in place and no state is set inside the effect itself.
    const timer = window.setTimeout(() => {
      // The Everyday page links here with ?place=<id>.
      const url = new URL(window.location.href);
      const place = url.searchParams.get("place");
      if (!place) return;
      url.searchParams.delete("place");
      window.history.replaceState(window.history.state, "", url);
      openPlaceRef.current(place);
    });
    return () => window.clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    void listRoleplayRolesAction()
      .catch(() => null)
      .then((result) => {
        if (!active) return;
        const list = result?.ok ? result.data : [];
        setRoles(list);
        // "Practise" on the personas page links here with ?persona=<key>.
        const url = new URL(window.location.href);
        const wanted = url.searchParams.get("persona");
        if (!wanted) return;
        const role = list.find((item) => roleKey(item.name) === wanted);
        url.searchParams.delete("persona");
        window.history.replaceState(window.history.state, "", url);
        if (role) applySceneRef.current(roleLabel(role.name), role.prompt);
        else setSceneError("That persona could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [ready]);

  const handleGenerate = (hint: string) => {
    setSceneError(null);
    setSceneStatus(null);
    startGenerating(async () => {
      const done = trackSessionWork(TOOL_ID);
      try {
        const result = await roleplayScenarioAction({ hint });
        if (result.ok) applySceneRef.current(result.data.title, result.data.system_prompt);
        else setSceneError(result.error);
      } catch {
        setSceneError("Could not reach the server. Please try again.");
      } finally {
        done();
      }
    });
  };

  const handleSend = () => {
    const line = draft.value.trim();
    if (!line || isPending) return;
    if (!pair.chosen) return setError("Choose a language pair first. Your message is still in the box.");
    if (!persona.trim()) return setError("Choose a scene or describe who you are talking to first.");
    if (line.length > MESSAGE_MAX) {
      return setError(`Keep one message under ${MESSAGE_MAX} characters (yours has ${line.length}).`);
    }

    const seed = settings.value.seed.trim() || newSeed("session");
    if (!settings.value.seed.trim()) settings.setValue((current) => ({ ...current, seed }));

    const userMessage: RoleplayUiMessage = { role: "user", content: line, language: pair.targetLanguage };
    const sent = [...messages, userMessage];
    history.setValue(sent);
    draft.setValue("");
    setError(null);
    setReplaced(null);

    startTransition(async () => {
      const done = trackSessionWork(TOOL_ID);
      let failure: string | null = null;
      try {
        const result = await roleplayChatAction({
          system_prompt: persona.trim(),
          history: sent.map(({ role, content }) => ({ role, content })),
          message: line,
          language: pair.targetLanguage,
          level,
          seed,
          additional_instructions: settings.value.additional_instructions.trim(),
        });
        if (result.ok) {
          history.setValue((current) => [
            ...current,
            {
              role: "assistant",
              content: result.data.response_message,
              reading: result.data.response_reading,
              translation: result.data.response_translation,
              feedback: result.data.feedback,
              language: pair.targetLanguage,
            },
          ]);
        } else {
          failure = result.error;
        }
      } catch {
        failure = "Could not reach the server.";
      } finally {
        done();
      }
      if (failure) {
        // Put the unanswered line back in the box, so sending again does not duplicate it.
        history.setValue((current) => (current[current.length - 1] === userMessage ? current.slice(0, -1) : current));
        draft.setValue((current) => (current.trim() === "" ? line : current));
        setError(`${failure} Your message was not sent. It is back in the box.`);
      }
    });
  };

  const handleRetry = () => {
    const index = messages.map((message) => message.role).lastIndexOf("user");
    if (index < 0) return;
    draft.setValue(messages[index].content);
    history.setValue(messages.slice(0, index));
    setError(null);
  };

  const handleNew = () => {
    history.setValue([]);
    draft.setValue("");
    settings.setValue((current) => ({ ...current, seed: "" }));
    setError(null);
    setReplaced(null);
  };

  const handleUndo = () => {
    if (!replaced) return;
    settings.setValue(replaced.settings);
    history.setValue(replaced.messages);
    setReplaced(null);
    setSceneStatus(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(chatToMarkdown(title, messages));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the text and copy it by hand.");
    }
  };

  const headerActions = (
    <ChatHeaderActions
      newLabel="Restart scene"
      status={history.status}
      hasMessages={messages.length > 0}
      disabled={isPending}
      onNew={handleNew}
    />
  );

  const sceneForm = (
    <SceneForm
      languageBar={<ToolLanguagePair />}
      persona={persona}
      level={level}
      instructions={settings.value.additional_instructions}
      roles={roles}
      disabled={busy}
      generating={isGenerating}
      status={sceneStatus}
      error={sceneError}
      hint={hint}
      onHintChange={setHint}
      onPick={applyScene}
      onSurprise={() => {
        const scenario = pickRandomScenario(settings.value.scene_title);
        applyScene(scenario.title, scenario.systemPrompt);
      }}
      onGenerate={handleGenerate}
      onPersonaChange={(value) => {
        setSceneStatus(null);
        settings.setValue((current) => ({ ...current, system_prompt: value, scene_title: "" }));
      }}
      onLevelChange={(value) => settings.setValue((current) => ({ ...current, level: value }))}
      onInstructionsChange={(value) =>
        settings.setValue((current) => ({ ...current, additional_instructions: value }))
      }
    />
  );

  const progress = progressLine(conversationProgress(messages));
  const sceneCard = (
    <SceneCard
      title={title}
      persona={persona}
      level={level}
      language={pair.targetLanguage}
      reached={reached}
      progress={progress}
      showExamples={messages.length === 0}
      disabled={busy}
      onPick={(scenario) => applyScene(scenario.title, scenario.systemPrompt)}
    />
  );

  const notices = (
    <>
      {replaced && messages.length === 0 && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm">
          <span>New scene. Your earlier chat was cleared.</span>
          <Button type="button" variant="outline" size="sm" className="h-11 md:h-8" onClick={handleUndo} disabled={busy}>
            <Undo2 aria-hidden="true" />
            Undo
          </Button>
        </div>
      )}
      {offered && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm">
          <span>Your chat is still here. Switch to “{offered.title}”?</span>
          <span className="flex gap-2">
            <Button type="button" variant="outline" size="sm" className="h-11 md:h-8" onClick={() => applyScene(offered.title, offered.systemPrompt)} disabled={busy}>
              Start that scene
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-11 md:h-8" onClick={() => setOffered(null)}>
              Keep this chat
            </Button>
          </span>
        </div>
      )}
      {chatLanguage && pair.chosen && chatLanguage !== pair.targetLanguage && (
        <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
          This chat started in {chatLanguage}; new replies will be in {pair.targetLanguage}. Use “Restart scene” for a clean start.
        </p>
      )}
    </>
  );

  const renderChat = (fill: boolean, intro?: ReactNode) => (
    <ChatSurface
      fill={fill}
      intro={intro}
      maxLength={MESSAGE_MAX}
      icon={Theater}
      emptyTitle="You speak first"
      emptyHint={`Greet the character or ask for something, in ${pair.targetLanguage}. Mistakes are fine: that is what the coach is for.`}
      hasMessages={messages.length > 0}
      transcript={
        <>
          <RoleplayTranscript messages={messages} isPending={isPending} />
          {!isPending && hasUserLine && (
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-11 md:h-8"
                onClick={handleRetry}
                disabled={draft.value.trim() !== ""}
                title={draft.value.trim() ? "Send or clear the message box first" : "Remove your last line and its reply, then say it again"}
              >
                <Undo2 aria-hidden="true" />
                Redo my last line
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-11 md:h-8" onClick={() => void handleCopy()}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? "Copied" : "Copy chat"}
              </Button>
            </div>
          )}
        </>
      }
      pending={isPending}
      error={error}
      value={draft.value}
      onChange={draft.setValue}
      onSubmit={handleSend}
      placeholder={`Say something in ${pair.targetLanguage}…`}
    />
  );

  if (isPhone) {
    return (
      <RoleplayPhoneView
        title={title}
        persona={persona}
        level={level}
        language={pair.targetLanguage}
        reached={reached}
        progress={progress}
        started={messages.length > 0}
        sheetOpen={sheetOpen}
        onSheetOpenChange={setSheetOpen}
        headerActions={headerActions}
        settings={sceneForm}
        chat={renderChat(
          true,
          <>
            {!pair.chosen && <ToolLanguagePair />}
            {!sheetOpen && sceneError && (
              <p role="alert" className="text-sm text-destructive">{sceneError}</p>
            )}
            {!sheetOpen && isGenerating && (
              <p role="status" className="text-sm text-muted-foreground">Writing the scene…</p>
            )}
            {messages.length === 0 && sceneCard}
            {notices}
          </>,
        )}
      />
    );
  }

  // Desktop: the chat is the main column and holds the window height, so the composer stays in
  // view. The scene settings sit beside it (below it on narrow screens).
  return (
    <FeaturePage
      header={
        <PageHeader
          icon={Theater}
          title="Roleplay Chat"
          description="Practise a conversation in your target language. The character stays in role, and a coach corrects each of your lines."
          actions={headerActions}
        />
      }
      aside={sceneForm}
      asideLabel="Scene settings"
    >
      <div className="flex h-[clamp(28rem,calc(100dvh_-_15rem),50rem)] min-h-0 flex-col gap-3">
        {messages.length > 0 && sceneCard}
        {notices}
        <div className="min-h-0 flex-1">
          {/* The language pair is chosen in the settings panel beside the chat, so it is not repeated here. */}
          {renderChat(true, messages.length === 0 ? sceneCard : undefined)}
        </div>
      </div>
    </FeaturePage>
  );
}
