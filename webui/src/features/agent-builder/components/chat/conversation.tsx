// src/features/agent-builder/components/chat/conversation.tsx
/**
 * One conversation: loads the saved history, streams replies from the agent,
 * handles tool approvals, and sends the first message of a new branch. Mounted
 * with a key per thread, so switching threads starts a fresh useChat instance.
 */
"use client";

import { speakText } from "@/features/utilities/text-to-speech/lib/browser-speech";
import { messageText } from "../../lib/chat-export";
import { errorText } from "../../lib/error-text";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsPhone } from "@/hooks/usePhoneViewport";
import { saveQuizAnswer, setChatCanvas, setChatDiagram } from "../../actions/canvas-actions";
import { loadChatMessages, setMessageFeedback, type ChatContext, type ChatHistory } from "../../actions/chat-actions";
import type { VersionSet } from "../../lib/chat-branches";
import { canvasChange, mergeAnswers, readItems, withAnswer, type QuizAnswers } from "../../lib/workspace";
import type { FormField } from "../../lib/start-form";
import type { FeedbackReason, FeedbackRating } from "../../lib/message-feedback";
import { makeKeyConcepts, saveChatSettings } from "../../actions/chat-extras-actions";
import type { ChatSettingField, FollowUp } from "../../prebuilt/types";
import type { ConceptsState } from "./cards/key-concepts";
import { createPortal } from "react-dom";
import { CanvasPanel } from "./canvas-panel";
import { ChatTools } from "./chat-tools";
import { ChatInput } from "./chat-input";
import { isNoModel } from "./chat-model";
import { ChatSettingsBar } from "./chat-settings-bar";
import { StartForm, type FormSubmission } from "./start-form";
import { ChatMessages } from "./chat-messages";
import { ContextBar } from "./context-bar";
import { TurnOnButton } from "./turn-on-button";
import { ReplacedLink } from "./replaced-link";
import { WorkspaceAside } from "./workspace-aside";
import { WorkspacePanel, type WorkspaceTab } from "./workspace-panel";

const ADMIN_POLL_MS = 5000;

interface ConversationProps {
  agentId: string;
  threadId: string;
  agentName: string;
  /** What the agent is for. Shown under the greeting on an empty conversation. */
  agentDescription?: string;
  /** Model that answers, named in the composer note so the user knows where messages go. */
  agentModel?: string;
  /** Example prompts for an empty conversation. */
  starters?: string[];
  startForm?: FormField[];
  settingFields?: ChatSettingField[];
  followUps?: FollowUp[];
  keyConcepts?: boolean;
  math?: boolean;
  /** Reads each finished reply aloud. */
  autoSpeak?: boolean;
  /** False for remote (A2A) agents, which can't be branched. */
  supportsBranching: boolean;
  onMessageSent: () => void;
  /** Creates a branch before the given user message and opens it with the new text. */
  onBranch: (userOrdinal: number, text: string) => void;
  versionsFor: (userOrdinal: number) => VersionSet | null;
  onOpenVersion: (threadId: string) => void;
  /** Text to send once this conversation's history has loaded (the first message of a new branch). */
  pendingText?: string;
  onPendingSent: () => void;
  /** The user switched this prebuilt agent off: read only, with a button to turn it on. */
  turnedOff?: boolean;
  /** The agent this one was merged into, when it was. */
  replacedBy?: { id: string; name: string };
  /** The agent was edited after this conversation started. */
  updatedNote?: boolean;
  /** The workspace was opened, so the page can make room for it. */
  onWorkspaceOpen?: () => void;
  /** Opens the Memory dialog. Omitted for agents without memory. */
  onOpenMemory?: () => void;
  /** The top bar's slot for the Tools and Workspace buttons. */
  controlsSlot?: HTMLElement | null;
}

export function Conversation({
  agentId,
  threadId,
  agentName,
  agentDescription,
  agentModel,
  starters,
  startForm,
  settingFields,
  followUps,
  keyConcepts,
  math,
  autoSpeak,
  supportsBranching,
  onMessageSent,
  onBranch,
  versionsFor,
  onOpenVersion,
  pendingText,
  onPendingSent,
  turnedOff,
  replacedBy,
  updatedNote,
  onWorkspaceOpen,
  onOpenMemory,
  controlsSlot,
}: ConversationProps) {
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [adminPending, setAdminPending] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Record<string, FeedbackRating>>({});
  const [feedbackReasons, setFeedbackReasons] = useState<Record<string, FeedbackReason>>({});

  const [context, setContext] = useState<ChatContext | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({});
  // Remounts the settings bar when the start form fills it.
  const [formRound, setFormRound] = useState(0);
  const [concepts, setConcepts] = useState<Record<string, ConceptsState>>({});
  // Null until loaded, and for remote agents.
  const [canvas, setCanvas] = useState<boolean | null>(null);
  const [diagramsOn, setDiagramsOn] = useState<boolean | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [tab, setTab] = useState<WorkspaceTab>("all");
  // Rows the user or a reply has opened or closed. The newest is open otherwise.
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({});
  const [focus, setFocus] = useState<{ id: string; at: number } | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers>({});
  const [canvasSaving, setCanvasSaving] = useState(false);
  const isPhone = useIsPhone();
  // A settings save still running, so the next message waits for it.
  const settingsSave = useRef<Promise<void>>(Promise.resolve());

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/agent-builder/chat",
        prepareSendMessagesRequest: ({ messages }) => ({
          body: { agentId, threadId, messages: messages.slice(-1) },
        }),
      }),
    [agentId, threadId],
  );

  // After a user approval, the last reply is sent back so the agent resumes.
  const { messages, sendMessage, setMessages, status, error, stop, addToolApprovalResponse } = useChat({
    id: threadId,
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  const busy = status === "submitted" || status === "streaming";
  const awaitingApproval = messages.some(
    (message) => message.parts.some((part) => isToolUIPart(part) && part.state === "approval-requested"),
  );
  const canBranch = supportsBranching && !busy && !compressing && !awaitingApproval && adminPending.length === 0;

  const applyHistory = useCallback(
    (history: ChatHistory) => {
      setMessages(history.messages);
      setAdminPending(history.adminPendingToolCallIds);
      setFeedback(history.feedback);
      setFeedbackReasons(history.feedbackReasons);
      setContext(history.context);
      setSettings(history.settings);
      setCanvas(history.canvas);
      setDiagramsOn(history.diagram);
      setQuizAnswers((current) => mergeAnswers(history.quizAnswers, current));
      // Keeps "loading" and "failed" for replies that have nothing saved yet.
      setConcepts((current) => ({ ...current, ...history.concepts }));
    },
    [setMessages],
  );

  // Finished canvas changes by the agent. The canvas reloads when this grows.
  const canvasWrites = messages.flatMap((message) => message.parts).filter((part) => canvasChange(part)).length;
  const items = readItems(messages);
  const newest = items.at(-1)?.id;
  const isRowOpen = (id: string) => openRows[id] ?? id === newest;

  function showItem(id: string) {
    const kind = items.find((item) => item.id === id)?.kind;
    // One thing at a time: the others fold away, and quiz choices are kept.
    setOpenRows(Object.fromEntries(items.map((item) => [item.id, item.id === id])));
    // Stay on a tab that lists it.
    setTab((current) => (current === (kind === "diagram" ? "diagrams" : "cards") ? current : "all"));
    setPanelOpen(true);
    setFocus((current) => ({ id, at: (current?.at ?? 0) + 1 }));
  }

  function showCanvas() {
    if (canvas !== true) {
      toast.message("The canvas is off for this chat. Turn it on under Tools.");
      return;
    }
    setTab("canvas");
    setPanelOpen(true);
  }

  // Something made while replying opens the workspace on it. Loading an old chat does not.
  const [seen, setSeen] = useState({ canvas: canvasWrites, items: items.length });
  if (canvasWrites !== seen.canvas || items.length !== seen.items) {
    setSeen({ canvas: canvasWrites, items: items.length });
    // A phone would cover the reply, so there the user opens it.
    if (busy && !isPhone) {
      if (canvasWrites > seen.canvas) {
        setTab("canvas");
        setPanelOpen(true);
      } else if (items.length > seen.items && newest) showItem(newest);
    }
  }
  const shown = panelOpen && !turnedOff;

  useEffect(() => {
    if (shown && !isPhone) onWorkspaceOpen?.();
    // Only when it opens, so the user can bring the chat list back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  function answerQuiz(key: string, question: number, choice: number) {
    setQuizAnswers((current) => withAnswer(current, key, question, choice));
    saveQuizAnswer(agentId, threadId, key, question, choice)
      .then((result) => {
        if (!result.ok) toast.error(result.error);
      })
      .catch(() => toast.error("Could not save your answer."));
  }

  function toggleCanvas(on: boolean) {
    setCanvas(on);
    setCanvasSaving(true);
    // The next message waits for the switch, so it runs with the right tools.
    settingsSave.current = setChatCanvas(agentId, threadId, on)
      .then((result) => {
        if (result.ok) return;
        setCanvas(!on);
        toast.error(result.error);
      })
      .catch(() => {
        setCanvas(!on);
        toast.error("Could not switch the canvas. Try again.");
      })
      .finally(() => setCanvasSaving(false));
  }

  function toggleDiagrams(on: boolean) {
    setDiagramsOn(on);
    // The next message waits for the switch, like the canvas.
    settingsSave.current = setChatDiagram(agentId, threadId, on)
      .then((result) => {
        if (result.ok) return;
        setDiagramsOn(!on);
        toast.error(result.error);
      })
      .catch(() => {
        setDiagramsOn(!on);
        toast.error("Could not switch diagrams. Try again.");
      });
  }

  // Tell the user when an admin's decision arrives, since the paused reply then carries on by itself.
  const wasWaitingForAdmin = useRef(false);
  useEffect(() => {
    const waiting = adminPending.length > 0;
    if (wasWaitingForAdmin.current && !waiting) {
      toast.message("An admin decided on a paused tool call.", {
        description: "The reply shows the result in the conversation.",
      });
    }
    wasWaitingForAdmin.current = waiting;
  }, [adminPending.length]);

  // Saves why a reply was rated down. The server keeps the reason only with a thumbs down.
  const rateReason = useCallback(
    (messageId: string, reason: FeedbackReason) => {
      const previous = feedbackReasons[messageId];
      setFeedbackReasons((current) => ({ ...current, [messageId]: reason }));
      setMessageFeedback(agentId, threadId, messageId, "down", reason).catch(() => {
        toast.error("Could not save the reason. Try again.");
        setFeedbackReasons((current) => {
          const next = { ...current };
          if (previous) next[messageId] = previous;
          else delete next[messageId];
          return next;
        });
      });
    },
    [agentId, threadId, feedbackReasons],
  );

  const rateReply = useCallback(
    (messageId: string, rating: FeedbackRating | null) => {
      const previous = feedback[messageId] ?? null;
      setFeedback((current) => {
        const next = { ...current };
        if (rating) next[messageId] = rating;
        else delete next[messageId];
        return next;
      });
      // A reason belongs to a thumbs down, so any other rating drops it here as well as on the server.
      if (rating !== "down") {
        setFeedbackReasons((current) => {
          const next = { ...current };
          delete next[messageId];
          return next;
        });
      }
      setMessageFeedback(agentId, threadId, messageId, rating).catch(() => {
        toast.error("Could not save your rating. Try again.");
        setFeedback((current) => {
          const next = { ...current };
          if (previous) next[messageId] = previous;
          else delete next[messageId];
          return next;
        });
      });
    },
    [agentId, threadId, feedback],
  );

  const reload = useCallback(
    () =>
      loadChatMessages(agentId, threadId).then((history) => {
        applyHistory(history);
        return history;
      }),
    [agentId, threadId, applyHistory],
  );

  // Written after the reply has finished, so it never holds up the reply or the next message.
  const listConcepts = useCallback(
    (history: ChatHistory) => {
      const last = history.messages.at(-1);
      if (!keyConcepts || last?.role !== "assistant" || history.concepts[last.id]) return;
      if (last.parts.some((part) => isToolUIPart(part) && !part.state.startsWith("output-"))) return;
      if (!last.parts.some((part) => part.type === "text" && part.text)) return;
      const set = (state: ConceptsState) => setConcepts((current) => ({ ...current, [last.id]: state }));
      set("loading");
      makeKeyConcepts(agentId, threadId, last.id)
        .then((result) => set(result.ok ? result.concepts : "failed"))
        .catch(() => set("failed"));
    },
    [agentId, threadId, keyConcepts],
  );

  useEffect(() => {
    let cancelled = false;
    loadChatMessages(agentId, threadId)
      .then((history) => {
        if (!cancelled) applyHistory(history);
      })
      .catch((err) => {
        if (!cancelled) toast.error(err instanceof Error ? err.message : "Failed to load conversation");
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });
    return () => {
      cancelled = true;
    };
  }, [agentId, threadId, applyHistory]);

  // A branch opens with its edited message still to send. Send it once the history is in place.
  const sentPending = useRef(false);
  useEffect(() => {
    if (loadingHistory || !pendingText || sentPending.current) return;
    sentPending.current = true;
    sendMessage({ text: pendingText });
    onPendingSent();
  }, [loadingHistory, pendingText, sendMessage, onPendingSent]);

  // When a reply ends (including one resumed after an approval), reload the
  // saved history so pending approvals and the thread title stay in sync.
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy) {
      onMessageSent();
      // A stopped or failed reply gets no concepts.
      reload()
        .then((history) => {
          if (status !== "ready") return;
          listConcepts(history);
          const last = history.messages.at(-1);
          if (autoSpeak && last?.role === "assistant") speakText(messageText(last), { onError: (message) => toast.error(message) });
        })
        .catch(() => undefined);
    }
    wasBusy.current = busy;
  }, [busy, status, onMessageSent, reload, listConcepts, autoSpeak]);

  // A tool waiting for an admin can only resolve elsewhere, so check for the decision.
  useEffect(() => {
    if (busy || adminPending.length === 0) return;
    const timer = setInterval(() => {
      reload().catch(() => undefined);
    }, ADMIN_POLL_MS);
    return () => clearInterval(timer);
  }, [busy, adminPending.length, reload]);

  const handleSend = useCallback(
    (text: string) => {
      if (busy || compressing) return;
      void settingsSave.current.then(() => sendMessage({ text }));
    },
    [busy, compressing, sendMessage],
  );

  function startFromForm({ message, settings: kept }: FormSubmission) {
    if (Object.keys(kept).length > 0) {
      const next = { ...settings, ...kept };
      setSettings(next);
      setFormRound((round) => round + 1);
      settingsSave.current = saveChatSettings(agentId, threadId, next)
        .then((result) => {
          if (!result.ok) toast.error(result.error);
        })
        .catch(() => {
          toast.error("Could not save the chat settings.");
        });
    }
    handleSend(message);
  }

  const empty = !loadingHistory && messages.length === 0 && !pendingText && !turnedOff;
  const [skippedForm, setSkippedForm] = useState(false);
  const hasForm = empty && Boolean(startForm?.length);
  // The form comes first. Skipping it brings the examples and the message box.
  const form = (hasForm && !skippedForm && startForm) || null;

  // While the form already asks for every setting, the settings bar would only repeat it.
  const formCoversSettings = form !== null && (settingFields ?? []).every((field) => form.some((asked) => asked.keep && asked.key === field.key));

  const handleBranch = useCallback(
    (userOrdinal: number, text: string) => {
      if (!canBranch) return;
      onBranch(userOrdinal, text);
    },
    [canBranch, onBranch],
  );

  const handleApproval = useCallback(
    (approvalId: string, approved: boolean) => {
      void addToolApprovalResponse({ id: approvalId, approved });
    },
    [addToolApprovalResponse],
  );

  const panel = shown && (
    <WorkspacePanel
      items={items}
      canvas={canvas === true && <CanvasPanel agentId={agentId} threadId={threadId} refreshKey={canvasWrites} busy={busy} onClose={() => setPanelOpen(false)} embedded />}
      canvasUsed={canvasWrites > 0}
      tab={tab}
      onTab={setTab}
      isOpen={isRowOpen}
      onToggle={(id) => setOpenRows((current) => ({ ...current, [id]: !isRowOpen(id) }))}
      focus={focus}
      quizAnswers={quizAnswers}
      onQuizAnswer={answerQuiz}
      onSend={handleSend}
      onClose={() => setPanelOpen(false)}
    />
  );

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
      {updatedNote && messages.length > 0 && (
        <p className="shrink-0 border-b bg-muted/40 px-4 py-1.5 text-center text-xs text-muted-foreground">
          This agent was updated after this conversation started.
        </p>
      )}
      {settingFields && !formCoversSettings && !loadingHistory && !turnedOff && (
        <ChatSettingsBar
          key={formRound}
          agentId={agentId}
          threadId={threadId}
          fields={settingFields}
          initial={settings}
          onSaving={(saving) => {
            settingsSave.current = saving;
          }}
        />
      )}
      <ChatMessages
        messages={messages}
        concepts={concepts}
        followUps={turnedOff || awaitingApproval ? undefined : followUps}
        math={math}
        status={status}
        loadingHistory={loadingHistory}
        agentName={agentName}
        agentDescription={agentDescription}
        starters={form || isNoModel(agentModel) ? undefined : starters}
        startForm={
          form ? (
            <StartForm agentId={agentId} fields={form} onStart={startFromForm} onSkip={() => setSkippedForm(true)} />
          ) : hasForm ? (
            <Button variant="link" className="h-11 md:h-8" onClick={() => setSkippedForm(false)}>Use the form instead</Button>
          ) : null
        }
        feedback={feedback}
        feedbackReasons={feedbackReasons}
        onRate={rateReply}
        onRateReason={rateReason}
        adminPending={adminPending}
        onApproval={handleApproval}
        onOpenItem={showItem}
        onOpenCanvas={showCanvas}
        canBranch={canBranch}
        onBranch={handleBranch}
        versionsFor={versionsFor}
        onOpenVersion={onOpenVersion}
        onStarter={handleSend}
        compressedThroughId={context?.compression?.throughMessageId}
      />
      {error && (
        <div role="alert" className="shrink-0 border-t border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {errorText(error)}
        </div>
      )}
      {context && !turnedOff && (
        <ContextBar
          agentId={agentId}
          threadId={threadId}
          context={context}
          blocked={busy || awaitingApproval || adminPending.length > 0}
          onChanged={reload}
          onPendingChange={setCompressing}
        />
      )}
      {controlsSlot && !turnedOff &&
        createPortal(
          <ChatTools
            onOpenMemory={onOpenMemory}
            canvas={canvas}
            onToggleCanvas={toggleCanvas}
            diagrams={diagramsOn}
            onToggleDiagrams={toggleDiagrams}
            disabled={busy || canvasSaving || awaitingApproval}
            count={items.length + (canvasWrites > 0 ? 1 : 0)}
            open={panelOpen}
            onOpenChange={setPanelOpen}
          />,
          controlsSlot,
        )}
      {turnedOff ? (
        <div className="flex shrink-0 flex-col items-center gap-2 border-t px-4 py-3 text-center text-sm text-muted-foreground">
          <p>{replacedBy ? `${agentName} is now part of ${replacedBy.name}.` : `${agentName} is turned off.`}</p>
          {replacedBy ? <ReplacedLink agent={replacedBy} /> : <TurnOnButton agentId={agentId} />}
        </div>
      ) : form ? null : (
        <ChatInput draftKey={`agent-chat.draft.${threadId}`} onSend={handleSend} busy={busy} loadingHistory={loadingHistory || compressing} onStop={stop} modelLabel={agentModel} />
      )}
      </div>
      {shown && !isPhone && <WorkspaceAside>{panel}</WorkspaceAside>}
      {isPhone && (
        <Sheet open={shown} onOpenChange={(open) => !open && setPanelOpen(false)}>
          <SheetContent side="right" showCloseButton={false} className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-none">
            <SheetTitle className="sr-only">Workspace</SheetTitle>
            <SheetDescription className="sr-only">Beside the chat.</SheetDescription>
            <div className="min-h-0 flex-1">{panel}</div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
