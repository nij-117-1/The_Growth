// src/features/linguistic/lesson/components/pages/LessonTutorPage.tsx
/**
 * Lesson Tutor page: the AI teaches one topic step by step in a chat. The learner starts with a
 * topic, answers the check questions, and asks for more. Each turn is one short model call, so the
 * first step appears quickly. Settings sit in the left column; the conversation (kept in
 * localStorage and sent back each turn) sits in the right.
 */
"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ChatHeaderActions } from "@/features/linguistic/components/ChatHeaderActions";
import { ChatSurface } from "@/features/linguistic/components/ChatSurface";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { cefrLevelOptions } from "@/features/linguistic/language-tester/lib/options";
import type { CefrLevel } from "@/features/linguistic/language-tester/types";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { lessonTopicAction, lessonTutorTurnAction } from "../../actions/tutor";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import type { LessonTutorUiMessage } from "../../types";
import { LessonTutorTranscript } from "../chat/LessonTutorTranscript";

/** Session list id for this tool. Switching sessions waits while a reply or topic is still running. */
const LESSON_TOOL_ID = "linguistic.lesson";
const SETTINGS_KEY = "linguistic.lesson.tutor.settings.v1";
const HISTORY_KEY = "linguistic.lesson.tutor.history.v1";
const DRAFT_KEY = "linguistic.lesson.tutor.draft.v1";

/** Input limits. They match the server schemas in types/index.ts and the topic hint schema. */
const MAX_TOPIC_CHARS = 200;
const MAX_HINT_CHARS = 300;
const MAX_INSTRUCTION_CHARS = 1000;
const MAX_MESSAGE_CHARS = 2000;
/** Only the last messages reach the model (server keeps HISTORY_TURNS * 2 = 24), so send no more. */
const HISTORY_SENT_TO_SERVER = 24;

/** One-tap learner replies for the moments a learner is stuck. Sent as the learner's own words. */
const QUICK_REPLIES = [
  "Explain that again, more simply.",
  "Give me another example.",
  "I'm not sure. Please give me a hint.",
] as const;

type TurnSource = "start" | "draft" | "quick";

interface LessonTutorSettings {
  topic: string;
  level: CefrLevel;
  additional_instructions: string;
}

const DEFAULT_SETTINGS: LessonTutorSettings = {
  topic: "",
  level: "A2",
  additional_instructions: "",
};

export function LessonTutorPage() {
  const settings = usePersistedState<LessonTutorSettings>({
    key: SETTINGS_KEY,
    initialValue: DEFAULT_SETTINGS,
  });
  const history = usePersistedState<LessonTutorUiMessage[]>({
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

  const started = history.value.length > 0;
  const level = settings.value.level ?? DEFAULT_SETTINGS.level;

  const [topicHint, setTopicHint] = useState("");
  const [topicStatus, setTopicStatus] = useState<{ tone: "info" | "error"; text: string } | null>(null);
  const [isTopicPending, startTopicTransition] = useTransition();
  const chosenPair = pair.chosen;

  // A send disables the composer, which drops keyboard focus. Put it back on desktop once the reply lands.
  const wasPending = useRef(false);
  useEffect(() => {
    const finished = wasPending.current && !isPending;
    wasPending.current = isPending;
    if (!finished) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const focusLost = !document.activeElement || document.activeElement === document.body;
    if (focusLost) {
      document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Your message"]')?.focus();
    }
  }, [isPending]);

  const handleGenerateTopic = useCallback(() => {
    if (isTopicPending || !chosenPair) return;
    setTopicStatus(null);
    startTopicTransition(async () => {
      const done = trackSessionWork(LESSON_TOOL_ID);
      try {
        const response = await lessonTopicAction({ hint: topicHint.trim(), level });
        settings.setValue((current) => ({ ...current, topic: response.topic }));
        setTopicStatus({ tone: "info", text: "Topic ready. Edit it if you like, then press Start lesson." });
      } catch (err) {
        setTopicStatus({
          tone: "error",
          text: err instanceof Error ? err.message : "Could not suggest a topic. Please try again.",
        });
      } finally {
        done();
      }
    });
  }, [chosenPair, isTopicPending, level, settings, topicHint]);

  /**
   * Sends one learner line (or the opening request) and appends the tutor's reply.
   * On failure the turn is rolled back: the transcript returns to what it was, and a typed answer
   * goes back into the composer, so nothing the learner wrote is lost.
   */
  const runTurn = useCallback(
    (learnerText: string, visibleText: string, source: TurnSource) => {
      const topic = settings.value.topic.trim();
      if (!topic) {
        setError("Enter a topic to learn first.");
        return;
      }
      if (!chosenPair) {
        setError("Choose a language pair before using this tool.");
        return;
      }
      if (isPending) return;

      const priorMessages = history.value;
      const userMessage: LessonTutorUiMessage = { role: "user", content: visibleText };
      history.setValue([...priorMessages, userMessage]);
      if (source === "draft") draft.setValue("");
      setError(null);

      startTransition(async () => {
        const done = trackSessionWork(LESSON_TOOL_ID);
        try {
          const response = await lessonTutorTurnAction({
            topic,
            level,
            additional_instructions: settings.value.additional_instructions.trim(),
            history: priorMessages
              .slice(-HISTORY_SENT_TO_SERVER)
              .map((message) => ({ role: message.role, content: message.content })),
            message: learnerText,
          });
          const tutorMessage: LessonTutorUiMessage = {
            role: "assistant",
            content: response.message,
            feedback: response.feedback.trim() || undefined,
          };
          history.setValue((current) => [...current, tutorMessage]);
        } catch (err) {
          history.setValue(priorMessages);
          if (source === "draft") draft.setValue(learnerText);
          setError(err instanceof Error ? err.message : "Something went wrong. Your message was kept. Try again.");
        } finally {
          done();
        }
      });
    },
    [chosenPair, draft, history, isPending, level, settings],
  );

  const handleStart = useCallback(() => {
    const topic = settings.value.topic.trim();
    if (!topic) {
      setError("Enter a topic to learn first.");
      return;
    }
    runTurn(`Start the lesson on: ${topic}`, `Teach me: ${topic}`, "start");
  }, [runTurn, settings.value.topic]);

  const handleSend = useCallback(() => {
    const text = draft.value.trim();
    if (!text) return;
    if (text.length > MAX_MESSAGE_CHARS) {
      setError(`Your answer is ${text.length} characters. The limit is ${MAX_MESSAGE_CHARS}. Shorten it, then send.`);
      return;
    }
    runTurn(text, text, "draft");
  }, [draft.value, runTurn]);

  const handleQuickReply = useCallback(
    (text: string) => {
      runTurn(text, text, "quick");
    },
    [runTurn],
  );

  const handleNewLesson = useCallback(() => {
    history.setValue([]);
    draft.setValue("");
    setError(null);
  }, [draft, history]);

  return (
    <ExplainerPageShell
      title="Lesson Tutor"
      description="Pick a topic and the AI teaches it step by step. Answer its check questions, ask for more, and get feedback as you go."
      hasResult={started}
      backLabel="Back to lesson settings"
      busy={isPending}
      busyLabel="Your tutor is writing the next step…"
      headerAction={
        <ChatHeaderActions
          newLabel="New lesson"
          status={history.status}
          hasMessages={started}
          disabled={isPending}
          onNew={handleNewLesson}
        />
      }
      form={
        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border border-border bg-card p-3">
            <div>
              <p className="text-sm font-medium">Topic</p>
              <p className="text-xs text-muted-foreground">
                Type your own topic, or let the AI suggest one at your level.
              </p>
            </div>
            <InputField
              className="h-11 md:h-8"
              label="Topic idea for AI (optional)"
              htmlFor="topic_hint"
              placeholder="e.g. something about travel or food"
              hint="The AI builds the topic around this idea."
              maxLength={MAX_HINT_CHARS}
              value={topicHint}
              onChange={(event) => setTopicHint(event.target.value)}
              disabled={isTopicPending || isPending || started}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 md:h-8"
              onClick={handleGenerateTopic}
              disabled={isTopicPending || isPending || started || !chosenPair}
            >
              <Sparkles aria-hidden="true" />
              {isTopicPending ? "Suggesting…" : "Generate topic with AI"}
            </Button>
            <InputField
              className="h-11 md:h-8"
              label="Topic"
              htmlFor="topic"
              placeholder="e.g. the passé composé, ordering food, JLPT N5 particles"
              hint={started ? "Locked while a lesson is running. Press New lesson to change it." : "The subject the tutor will teach."}
              maxLength={MAX_TOPIC_CHARS}
              value={settings.value.topic}
              onChange={(event) => settings.setValue((current) => ({ ...current, topic: event.target.value }))}
              disabled={isPending || started}
            />
            {topicStatus && (
              <p
                role={topicStatus.tone === "error" ? "alert" : "status"}
                className={cn("text-xs", topicStatus.tone === "error" ? "text-destructive" : "text-muted-foreground")}
              >
                {topicStatus.text}
              </p>
            )}
          </div>
          <ToolLanguagePair />
          <div className="space-y-1.5">
            <Label htmlFor="level" className="text-sm font-medium">
              Level
            </Label>
            <Select
              value={level}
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
          <OptionalFields label="More options (style or theme)">
            <TextareaField
              label="Additional Instructions"
              htmlFor="additional_instructions"
              placeholder="e.g. Use a train-travel theme, keep explanations very short."
              hint="Optional. Theme, style, or focus for the tutor."
              maxLength={MAX_INSTRUCTION_CHARS}
              value={settings.value.additional_instructions}
              onChange={(event) =>
                settings.setValue((current) => ({ ...current, additional_instructions: event.target.value }))
              }
              disabled={isPending}
            />
          </OptionalFields>
          {error && !started && (
            // On phones a failed start returns to this form page; the result pane (which has the
            // main error banner) is hidden there. Desktop shows the banner in the result pane.
            <p role="alert" className="text-sm text-destructive lg:hidden">
              {error}
            </p>
          )}
          {/* On desktop the form pane scrolls, so pin the primary action to its bottom edge (visible at 1366x768). */}
          {!started && (
            <div className="lg:sticky lg:bottom-0 lg:z-10 lg:bg-background lg:py-2">
              <button
                type="button"
                onClick={handleStart}
                disabled={isPending || !settings.value.topic.trim() || !chosenPair}
                className="h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 md:h-9"
              >
                {isPending ? "Preparing your first step…" : "Start lesson"}
              </button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            AI-generated replies. Your topic, level, language pair, extra instructions and your answers are sent
            to an AI model to write each reply. Check anything you need to rely on.
          </p>
        </div>
      }
      result={
        <ChatSurface
          icon={GraduationCap}
          emptyTitle="Start a lesson"
          emptyHint="Enter a topic on the left and press Start lesson. The tutor teaches one small step at a time."
          hasMessages={started}
          transcript={
            <>
              <LessonTutorTranscript messages={history.value} isPending={isPending} />
              {started && (
                <div role="group" aria-label="Quick replies" className="flex flex-wrap gap-2 pt-3">
                  {QUICK_REPLIES.map((text) => (
                    <Button
                      key={text}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-11 sm:h-8"
                      onClick={() => handleQuickReply(text)}
                      disabled={isPending || !chosenPair}
                    >
                      {text}
                    </Button>
                  ))}
                </div>
              )}
            </>
          }
          pending={isPending}
          error={error}
          value={draft.value}
          onChange={draft.setValue}
          onSubmit={handleSend}
          placeholder="Answer the question, or ask the tutor something…"
        />
      }
    />
  );
}
