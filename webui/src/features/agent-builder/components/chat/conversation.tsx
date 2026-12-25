// src/features/agent-builder/components/chat/conversation.tsx
/**
 * One conversation: loads the saved history, streams replies from the agent,
 * handles tool approvals, and sends the first message of a new branch. Mounted
 * with a key per thread, so switching threads starts a fresh useChat instance.
 */
"use client";

import { speakText } from "@/features/tools/text-to-speech/lib/browser-speech";
import { messageText } from "../../lib/chat-export";
import { errorText } from "../../lib/error-text";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import { toast } from "sonner";
import { loadChatMessages, setMessageFeedback, type ChatContext, type ChatHistory } from "../../actions/chat-actions";
import type { VersionSet } from "../../lib/chat-branches";
import type { FeedbackReason, FeedbackRating } from "../../lib/message-feedback";
import { makeKeyConcepts } from "../../actions/chat-extras-actions";
import type { ChatSettingField, FollowUp } from "../../prebuilt/types";
import type { ConceptsState } from "./cards/key-concepts";
import { ChatInput } from "./chat-input";
import { ChatSettingsBar } from "./chat-settings-bar";
import { ChatMessages } from "./chat-messages";
import { ContextBar } from "./context-bar";
import { TurnOnButton } from "./turn-on-button";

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
  /** The agent was edited after this conversation started. */
  updatedNote?: boolean;
}

export function Conversation({
  agentId,
  threadId,
  agentName,
  agentDescription,
  agentModel,
  starters,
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
  updatedNote,
}: ConversationProps) {
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [adminPending, setAdminPending] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Record<string, FeedbackRating>>({});
  const [feedbackReasons, setFeedbackReasons] = useState<Record<string, FeedbackReason>>({});

  const [context, setContext] = useState<ChatContext | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [concepts, setConcepts] = useState<Record<string, ConceptsState>>({});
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
      // Keeps "loading" and "failed" for replies that have nothing saved yet.
      setConcepts((current) => ({ ...current, ...history.concepts }));
    },
    [setMessages],
  );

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

  return (
    <>
      {updatedNote && messages.length > 0 && (
        <p className="shrink-0 border-b bg-muted/40 px-4 py-1.5 text-center text-xs text-muted-foreground">
          This agent was updated after this conversation started.
        </p>
      )}
      {settingFields && !loadingHistory && !turnedOff && (
        <ChatSettingsBar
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
        starters={starters}
        feedback={feedback}
        feedbackReasons={feedbackReasons}
        onRate={rateReply}
        onRateReason={rateReason}
        adminPending={adminPending}
        onApproval={handleApproval}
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
      {turnedOff ? (
        <div className="flex shrink-0 flex-col items-center gap-2 border-t px-4 py-3 text-center text-sm text-muted-foreground">
          <p>{agentName} is turned off.</p>
          <TurnOnButton agentId={agentId} />
        </div>
      ) : (
        <ChatInput draftKey={`agent-chat.draft.${threadId}`} onSend={handleSend} busy={busy} loadingHistory={loadingHistory || compressing} onStop={stop} modelLabel={agentModel} />
      )}
    </>
  );
}
