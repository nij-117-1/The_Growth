/**
 * Lesson Tutor page: the AI teaches one topic step by step in a chat. The left column sets up the
 * lesson, then shows it with the phrases taught so far; the right column is the conversation (kept
 * in the session and sent back each turn). Each turn is one short model call.
 */
"use client";

import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { ArrowRight, GraduationCap, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ChatHeaderActions } from "@/features/linguistic/components/ChatHeaderActions";
import { ChatSurface } from "@/features/linguistic/components/ChatSurface";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { cefrLevelOptions } from "@/features/linguistic/language-tester/lib/options";
import type { CefrLevel } from "@/features/linguistic/language-tester/types";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { lessonTutorTurnAction } from "../../actions/tutor";
import { collectPhrases, lessonToMarkdown } from "../../lib/transcript";
import { MAX_HISTORY_CONTENT_CHARS, MAX_HISTORY_MESSAGES, type LessonTutorUiMessage } from "../../types";
import { LessonTutorTranscript } from "../chat/LessonTutorTranscript";
import { PhraseList } from "../phrases/PhraseList";
import { PhraseSheet } from "../phrases/PhraseSheet";
import { LessonSetupFields } from "../setup/LessonSetupFields";
import { LessonIntro } from "./LessonIntro";

/** Session list id for this tool. Switching sessions waits while a reply or topic is still running. */
const LESSON_TOOL_ID = "linguistic.lesson";
const SETTINGS_KEY = "linguistic.lesson.tutor.settings.v1";
const HISTORY_KEY = "linguistic.lesson.tutor.history.v1";
const DRAFT_KEY = "linguistic.lesson.tutor.draft.v1";

/** Input limits. They match the server schemas in types/index.ts. */
const MAX_INSTRUCTION_CHARS = 1000;
const MAX_MESSAGE_CHARS = 2000;
const CONFIRM_WINDOW_MS = 4000;

/** One-tap learner replies. Sent as the learner's own words. */
const QUICK_REPLIES = ["Give me a hint.", "Explain that more simply.", "Give me another example."] as const;

interface LessonTutorSettings {
  topic: string;
  level: CefrLevel;
  additional_instructions: string;
  /** The language pair the running lesson started with. Missing in older saved lessons. */
  pair?: string;
}

const DEFAULT_SETTINGS: LessonTutorSettings = { topic: "", level: "A2", additional_instructions: "" };
const EMPTY_HISTORY: LessonTutorUiMessage[] = [];

/** What the model is asked for the first line of a lesson (the transcript shows "Teach me: …"). */
const openingRequest = (topic: string) => `Start the lesson on: ${topic}`;

export function LessonTutorPage() {
  const settings = usePersistedState<LessonTutorSettings>({ key: SETTINGS_KEY, initialValue: DEFAULT_SETTINGS });
  const history = usePersistedState<LessonTutorUiMessage[]>({ key: HISTORY_KEY, initialValue: EMPTY_HISTORY });
  const draft = usePersistedState<string>({ key: DRAFT_KEY, initialValue: "" });

  const pair = useToolLanguagePair();
  const pairKey = `${pair.nativeLanguage} → ${pair.targetLanguage}`;
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [confirmNext, setConfirmNext] = useState(false);
  useFollowLevel("lesson", settings.hydrated, (next) => settings.setValue((current) => ({ ...current, level: next })));

  const messages = history.value;
  const started = messages.length > 0;
  const topic = settings.value.topic;
  const level = settings.value.level ?? DEFAULT_SETTINGS.level;
  const phrases = collectPhrases(messages);
  const last = messages.at(-1);
  // A reply that never arrived (page closed or reloaded mid-turn) leaves the learner's line last.
  const unanswered = history.hydrated && !isPending && last?.role === "user";
  const completed = !isPending && last?.role === "assistant" && last.complete;
  const pairChanged = started && pair.chosen && !!settings.value.pair && settings.value.pair !== pairKey;

  useEffect(() => {
    if (!confirmNext) return;
    const timer = setTimeout(() => setConfirmNext(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmNext]);

  // A send disables the composer, which drops keyboard focus. Put it back on desktop once the reply lands.
  const wasPending = useRef(false);
  useEffect(() => {
    const finished = wasPending.current && !isPending;
    wasPending.current = isPending;
    if (!finished) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    if (!document.activeElement || document.activeElement === document.body) {
      document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Your message"]')?.focus();
    }
  }, [isPending]);

  /**
   * Sends one learner line and appends the tutor's reply to `prior`. On failure the transcript goes
   * back to `prior`, and a typed answer goes back into the composer.
   */
  function runTurn(
    lessonTopic: string,
    prior: LessonTutorUiMessage[],
    learnerText: string,
    visibleText: string,
    fromDraft = false,
  ) {
    if (!pair.chosen) {
      setError("Choose a language pair before using this tool.");
      return;
    }
    if (isPending) return;

    history.setValue([...prior, { role: "user", content: visibleText }]);
    if (fromDraft) draft.setValue("");
    setError(null);
    setConfirmNext(false);

    startTransition(async () => {
      const done = trackSessionWork(LESSON_TOOL_ID);
      const fail = (reason: string) => {
        history.setValue(prior);
        if (fromDraft) draft.setValue(learnerText);
        setError(reason);
      };
      try {
        const result = await lessonTutorTurnAction({
          topic: lessonTopic,
          level,
          additional_instructions: settings.value.additional_instructions.trim(),
          history: prior.slice(-MAX_HISTORY_MESSAGES).map((message) => ({
            role: message.role,
            content: message.content.slice(0, MAX_HISTORY_CONTENT_CHARS),
          })),
          message: learnerText,
        });
        if (!result.ok) {
          fail(result.error);
          return;
        }
        const reply = result.data;
        history.setValue((current) => [
          ...current,
          {
            role: "assistant",
            content: reply.message,
            feedback: reply.feedback || undefined,
            phrases: reply.phrases,
            targetLanguage: reply.targetLanguage,
            complete: reply.complete || undefined,
            nextTopic: reply.nextTopic || undefined,
          },
        ]);
      } catch {
        fail("Could not reach the server. Your text was kept. Try again.");
      } finally {
        done();
      }
    });
  }

  function startLesson(lessonTopic: string) {
    if (!pair.chosen) {
      setError("Choose a language pair before using this tool.");
      return;
    }
    settings.setValue((current) => ({ ...current, topic: lessonTopic, pair: pairKey }));
    draft.setValue("");
    runTurn(lessonTopic, [], openingRequest(lessonTopic), `Teach me: ${lessonTopic}`);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (started || isPending) return;
    if (!topic.trim()) {
      setError("Enter a topic to learn first.");
      return;
    }
    startLesson(topic.trim());
  }

  function handleSend() {
    const text = draft.value.trim();
    if (!text) return;
    if (text.length > MAX_MESSAGE_CHARS) {
      setError(`Your answer is ${text.length} characters. The limit is ${MAX_MESSAGE_CHARS}. Shorten it, then send.`);
      return;
    }
    runTurn(topic.trim(), messages, text, text, true);
  }

  function retryUnanswered() {
    if (!last) return;
    const prior = messages.slice(0, -1);
    const learnerText = prior.length === 0 ? openingRequest(topic.trim()) : last.content;
    runTurn(topic.trim(), prior, learnerText, last.content);
  }

  function handleNextLesson(nextTopic: string) {
    if (!confirmNext) {
      setConfirmNext(true);
      return;
    }
    startLesson(nextTopic);
  }

  function handleNewLesson() {
    history.setValue([]);
    // A finished or abandoned topic should not look like the next one.
    settings.setValue((current) => ({ ...current, topic: "", pair: undefined }));
    draft.setValue("");
    setError(null);
    setConfirmNext(false);
  }

  const levelField = (
    <div className="space-y-1.5">
      <Label htmlFor="level" className="text-sm font-medium">
        {started ? "Level for the next steps" : "Your level"}
      </Label>
      <Select
        value={level}
        onValueChange={(value) => settings.setValue((current) => ({ ...current, level: value as CefrLevel }))}
        disabled={isPending}
      >
        <SelectTrigger id="level" className="w-full data-[size=default]:h-11 md:data-[size=default]:h-9">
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
  );

  const instructionsField = (
    <OptionalFields label="More options (style or theme)">
      <TextareaField
        label="Instructions for the tutor (optional)"
        htmlFor="additional_instructions"
        placeholder="e.g. Use a train-travel theme, keep explanations very short."
        maxLength={MAX_INSTRUCTION_CHARS}
        value={settings.value.additional_instructions}
        onChange={(event) =>
          settings.setValue((current) => ({ ...current, additional_instructions: event.target.value }))
        }
        disabled={isPending}
      />
    </OptionalFields>
  );

  const privacyNote = (
    <p className="text-xs text-muted-foreground">
      AI-generated replies. Your topic, level, language pair, instructions and answers are sent to an AI model. Check
      anything you need to rely on.
    </p>
  );

  return (
    <ExplainerPageShell
      title="Lesson Tutor"
      description="Learn one point of your new language in short steps: the tutor explains, asks you a question, and corrects your answer."
      hasResult={started}
      backLabel={started ? "Topic and phrases" : "Choose a topic"}
      resultLabel="Continue lesson"
      busy={isPending}
      busyLabel="Your tutor is writing the next step…"
      headerAction={
        // Phones: with no lesson yet the button is only a disabled icon, so it gives up its row.
        // The draft menu inside still renders, because it portals into the navbar.
        <div className={started ? "contents" : "max-md:hidden md:contents"}>
          <ChatHeaderActions
            newLabel="New lesson"
            status={history.status}
            hasMessages={started}
            disabled={isPending}
            onNew={handleNewLesson}
          />
        </div>
      }
      form={
        started ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">Current lesson</p>
              <p dir="auto" className="break-words text-sm font-semibold">
                {topic}
              </p>
            </div>
            <ToolLanguagePair />
            {phrases.length > 0 && (
              <section aria-labelledby="lesson-phrases" className="space-y-2 rounded-lg border border-border p-3">
                <h2 id="lesson-phrases" className="text-sm font-semibold">
                  Phrases from this lesson ({phrases.length})
                </h2>
                <PhraseList phrases={phrases} hideable />
              </section>
            )}
            {levelField}
            {instructionsField}
            {privacyNote}
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <ToolLanguagePair />
            <LessonSetupFields
              toolId={LESSON_TOOL_ID}
              topic={topic}
              level={level}
              disabled={isPending || !pair.chosen}
              onTopicChange={(next) => {
                settings.setValue((current) => ({ ...current, topic: next }));
                setError(null);
              }}
            />
            {levelField}
            {instructionsField}
            {/* The form pane scrolls on desktop, so pin the primary action to its bottom edge. */}
            <div
              data-form-actions
              className="space-y-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:bg-background max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:sticky lg:bottom-0 lg:z-10 lg:bg-background lg:py-2"
            >
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="h-12 w-full text-base md:h-9 md:text-sm" disabled={isPending || !topic.trim() || !pair.chosen}>
                Start lesson
              </Button>
            </div>
            {privacyNote}
          </form>
        )
      }
      result={
        started ? (
          <div className="space-y-3">
            <div className="flex items-center justify-end gap-2">
              {/* Phones show one page at a time, so the chat names its own topic. */}
              <div className="min-w-0 flex-1 md:hidden">
                <p dir="auto" className="truncate text-sm font-semibold">
                  {topic}
                </p>
                <p className="text-xs text-muted-foreground">Level {level}</p>
              </div>
              {phrases.length > 0 && <PhraseSheet phrases={phrases} />}
              <ResultActions
                getText={() => lessonToMarkdown(topic, level, messages)}
                filename={`lesson-${topic}`}
                disabled={isPending}
              />
            </div>
            {pairChanged && (
              <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
                This lesson started as {settings.value.pair}, and your pair is now {pairKey}. New replies use the new
                pair. Press New lesson to start fresh.
              </p>
            )}
            <ChatSurface
              maxLength={2000}
              icon={GraduationCap}
              emptyTitle="Start a lesson"
              emptyHint="Choose a topic and press Start lesson."
              hasMessages={started}
              transcript={
                <>
                  <LessonTutorTranscript messages={messages} isPending={isPending} />
                  {unanswered ? (
                    <div role="status" className="flex flex-wrap items-center gap-2 pt-3 text-sm">
                      <span className="text-muted-foreground">No reply arrived for your last message.</span>
                      <Button type="button" variant="outline" className="h-11 gap-1.5 md:h-8" onClick={retryUnanswered}>
                        <RotateCcw aria-hidden="true" />
                        Try again
                      </Button>
                    </div>
                  ) : completed ? (
                    <div role="status" className="mt-3 space-y-2 rounded-lg border border-border bg-card p-3">
                      <p className="text-sm font-semibold">Lesson complete</p>
                      <p className="text-sm text-muted-foreground">
                        Test yourself on the phrases, or keep asking questions below.
                      </p>
                      {last.nextTopic && (
                        <Button
                          type="button"
                          variant={confirmNext ? "destructive" : "default"}
                          className="h-auto min-h-11 w-full whitespace-normal py-2 sm:w-auto md:min-h-9"
                          onClick={() => handleNextLesson(last.nextTopic ?? "")}
                        >
                          {confirmNext ? "Tap again to replace this lesson" : `Next lesson: ${last.nextTopic}`}
                          <ArrowRight aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  ) : (
                    // Phones: one swipeable row, so the replies do not push the composer down.
                    <div
                      role="group"
                      aria-label="Quick replies"
                      className="flex flex-wrap gap-2 pt-3 max-md:flex-nowrap max-md:overflow-x-auto max-md:pb-1 max-md:pl-1 max-md:pr-8 max-md:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]"
                    >
                      {QUICK_REPLIES.map((text) => (
                        <Button
                          key={text}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-11 md:h-8"
                          onClick={() => runTurn(topic.trim(), messages, text, text)}
                          disabled={isPending || !pair.chosen}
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
          </div>
        ) : (
          <LessonIntro />
        )
      }
    />
  );
}
