// src/features/tools/tasks/components/TasksAssistant.tsx
/**
 * Floating Tasks assistant. A round button sits in the corner of every Tasks page; it opens a
 * chat panel with the Task Manager agent, which can read and change the user's tasks, projects
 * and views. It uses the same chat route and approval steps as the agent page, so each change
 * waits for the user's yes. After a change the task list reloads, and a view change moves the page.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from "ai";
import { toast } from "sonner";
import { Bot, Check, Loader2, Maximize2, Plus, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { createChatThread, listChatThreads, loadChatMessages } from "@/features/agent-builder/actions/chat-actions";
import { errorText } from "@/features/agent-builder/lib/error-text";
import { useTaskStore } from "../context/tasks-store-context";

/** The Task Manager agent. Its id never changes, so saved chats keep working. */
export const AGENT_ID = "builtin-task-manager";
export const ASSISTANT_PAGE_HREF = "/tasks/assistant";
const THREAD_KEY = "tasks-assistant.thread";
const STARTERS = ["What is due today?", "Add a task for tomorrow", "Create a project called…", "Show my board"];
const INPUT_ID = "tasks-assistant-input";

const TOOL_LABELS: Record<string, string> = {
  tasks_add: "Add task",
  tasks_update: "Change task",
  tasks_complete: "Complete task",
  tasks_subtask_add: "Add step",
  projects_create: "Create project",
  reminders_add: "Add reminder",
  reminders_update: "Change reminder",
};

/** Finds the chat saved on this browser, or starts a new one. The agent's chats are the user's own. */
export async function openThread(): Promise<string> {
  const mine = await listChatThreads(AGENT_ID);
  const saved = window.localStorage.getItem(THREAD_KEY);
  if (saved && mine.some((thread) => thread.id === saved)) return saved;
  return startNewThread();
}

/** Starts a fresh chat and makes it the one the panel and page use. The old chat stays in the agent's list. */
export async function startNewThread(): Promise<string> {
  const created = await createChatThread(AGENT_ID);
  window.localStorage.setItem(THREAD_KEY, created.id);
  return created.id;
}

/** Starts a fresh chat. Disabled while one is being made, so a double tap makes only one. */
export function NewChatButton({ onCreated, className }: { onCreated: (threadId: string) => void; className?: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      className={cn("h-11 md:h-9", className)}
      disabled={pending}
      onClick={() => {
        setPending(true);
        startNewThread()
          .then(onCreated)
          .catch(() => toast.error("Could not start a new chat. Try again."))
          .finally(() => setPending(false));
      }}
    >
      <Plus aria-hidden="true" />
      New chat
    </Button>
  );
}

/** "title: Buy milk, due: 2027-01-03". Shows what a change will do, so the user can judge it. */
function describeInput(input: unknown): string {
  if (!input || typeof input !== "object") return "";
  return Object.entries(input as Record<string, unknown>)
    .filter(([, value]) => value !== undefined && value !== "" && value !== null)
    .map(([key, value]) => `${key.replace(/_/g, " ")}: ${String(value)}`)
    .join(", ");
}

function toolTitle(name: string): string {
  return TOOL_LABELS[name] ?? name.replace(/_/g, " ");
}

function toolIds(messages: UIMessage[]): string[] {
  return messages.flatMap((message) => message.parts.filter(isToolUIPart).map((part) => part.toolCallId));
}

export function TasksAssistant() {
  const store = useTaskStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [setupError, setSetupError] = useState("");
  const starting = useRef(false);

  useEffect(() => {
    if (!open || threadId || starting.current) return;
    starting.current = true;
    openThread()
      .then(setThreadId)
      .catch(() => setSetupError("The assistant could not start. Check that the Task Manager is turned on, then try again."))
      .finally(() => {
        starting.current = false;
      });
  }, [open, threadId]);

  useEffect(() => {
    if (open) document.getElementById(INPUT_ID)?.focus();
  }, [open]);

  // The assistant's own page already shows the chat, so the overlay steps aside there.
  if (pathname === ASSISTANT_PAGE_HREF) return null;

  return (
    <>
      {!open && (
        <Button
          type="button"
          aria-label="Open the Tasks assistant"
          aria-expanded={false}
          onClick={() => setOpen(true)}
          className="fixed right-4 bottom-4 z-50 size-14 rounded-full shadow-lg"
        >
          <Bot className="size-6" aria-hidden="true" />
        </Button>
      )}

      <section
        role="dialog"
        aria-label="Tasks assistant"
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        className={cn(
          "fixed inset-x-2 bottom-2 z-50 flex h-[min(36rem,calc(100dvh-1rem))] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl",
          "sm:inset-x-auto sm:right-4 sm:bottom-4 sm:h-[min(36rem,calc(100dvh-2rem))] sm:w-96",
        )}
      >
        <header className="flex shrink-0 items-center gap-2 border-b px-4 py-3">
          <Bot className="size-5 text-primary" aria-hidden="true" />
          <h2 className="min-w-0 flex-1 text-base font-semibold">Tasks assistant</h2>
          <NewChatButton className="h-11 px-3 text-sm md:h-8" onCreated={setThreadId} />
          <Button asChild variant="ghost" className="size-11 md:size-8">
            <Link href={ASSISTANT_PAGE_HREF} aria-label="Open the assistant full page" title="Open full page">
              <Maximize2 aria-hidden="true" />
            </Link>
          </Button>
          <Button type="button" variant="ghost" className="size-11 md:size-8" aria-label="Close the Tasks assistant" onClick={() => setOpen(false)}>
            <X aria-hidden="true" />
          </Button>
        </header>

        {threadId ? (
          <AssistantConversation key={threadId} threadId={threadId} onChanged={store.refresh} />
        ) : (
          <div className="flex flex-1 items-center justify-center p-4 text-sm text-muted-foreground">
            {setupError || (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Starting…
              </span>
            )}
          </div>
        )}
      </section>
    </>
  );
}

interface ConversationProps {
  threadId: string;
  onChanged: () => void;
}

/** The chat itself: history, messages, approvals and the message box. Used by the overlay and the page. */
export function AssistantConversation({ threadId, onChanged }: ConversationProps) {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [draft, setDraft] = useState("");
  /** Tool calls whose page move has already happened, so a reload does not move the user again. */
  const moved = useRef(new Set<string>());

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/agent-builder/chat",
        prepareSendMessagesRequest: ({ messages }) => ({
          body: { agentId: AGENT_ID, threadId, messages: messages.slice(-1) },
        }),
      }),
    [threadId],
  );

  const { messages, sendMessage, setMessages, status, error, addToolApprovalResponse } = useChat({
    id: threadId,
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  useEffect(() => {
    let active = true;
    loadChatMessages(AGENT_ID, threadId)
      .then((history) => {
        if (!active) return;
        // Views opened in earlier chats are not opened again.
        toolIds(history.messages).forEach((id) => moved.current.add(id));
        setMessages(history.messages);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setHistoryError("Could not load this conversation.");
      });
    return () => {
      active = false;
    };
  }, [threadId, setMessages]);

  const busy = status === "submitted" || status === "streaming";
  const awaiting = messages.some((message) => message.parts.some((part) => isToolUIPart(part) && part.state === "approval-requested"));
  const finishedTools = messages.reduce(
    (count, message) => count + message.parts.filter((part) => isToolUIPart(part) && part.state === "output-available").length,
    0,
  );

  // Reload the task list whenever a tool has finished, so the page shows the change at once.
  const seenTools = useRef(0);
  useEffect(() => {
    if (!loaded || finishedTools === seenTools.current) return;
    seenTools.current = finishedTools;
    onChanged();
  }, [finishedTools, loaded, onChanged]);

  // A view or project the assistant opened moves the page there.
  useEffect(() => {
    if (!loaded) return;
    for (const message of messages) {
      for (const part of message.parts) {
        if (!isToolUIPart(part) || part.state !== "output-available" || moved.current.has(part.toolCallId)) continue;
        const target = (part.output as { navigate?: unknown } | undefined)?.navigate;
        if (typeof target === "string") {
          moved.current.add(part.toolCallId);
          router.push(target);
        }
      }
    }
  }, [messages, loaded, router]);

  function send(text: string) {
    const clean = text.trim();
    if (!clean || busy || awaiting) return;
    setDraft("");
    sendMessage({ text: clean });
  }

  const blocked = busy || awaiting || !loaded;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
        {historyError && <p className="text-sm text-destructive">{historyError}</p>}
        {loaded && messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Ask me to add or finish a task, create a project, or show you a list. I will ask before I change anything.
            </p>
            <div className="flex flex-wrap gap-2">
              {STARTERS.map((text) => (
                <Button key={text} type="button" variant="outline" className="h-11 md:h-8" onClick={() => send(text)}>
                  {text}
                </Button>
              ))}
            </div>
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className={cn("flex flex-col gap-2", message.role === "user" ? "items-end" : "items-start")}>
            {message.parts.map((part, index) => (
              <MessagePart
                key={`${message.id}-${index}`}
                part={part}
                fromUser={message.role === "user"}
                onApproval={(id, approved) => void addToolApprovalResponse({ id, approved })}
              />
            ))}
          </div>
        ))}
        {busy && !awaiting && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Thinking…
          </p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{errorText(error)}</p>}
      </div>

      <form
        className="flex shrink-0 gap-2 border-t p-3"
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <Input
          id={INPUT_ID}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Message the Tasks assistant"
          placeholder={awaiting ? "Answer the request above first" : "Ask or tell me what to do"}
          maxLength={2000}
          disabled={awaiting || !loaded}
          className="h-11 text-base md:h-9"
        />
        <Button type="submit" className="h-11 md:h-9" disabled={blocked || !draft.trim()} aria-label="Send">
          <Send aria-hidden="true" />
        </Button>
      </form>
    </>
  );
}

function MessagePart({
  part,
  fromUser,
  onApproval,
}: {
  part: UIMessage["parts"][number];
  fromUser: boolean;
  onApproval: (approvalId: string, approved: boolean) => void;
}) {
  if (part.type === "text") {
    if (!part.text.trim()) return null;
    // The user's own words are shown as typed. The assistant's reply is Markdown (lists, bold, links).
    if (fromUser) {
      return (
        <p className="max-w-[85%] rounded-2xl bg-primary px-3 py-2 text-sm break-words whitespace-pre-wrap text-primary-foreground">
          {part.text}
        </p>
      );
    }
    return (
      <div className="w-full max-w-[90%] rounded-2xl bg-muted px-3 py-2">
        <MarkdownContent content={part.text} layout="prose" size="compact" listen={false} className="text-sm leading-relaxed" />
      </div>
    );
  }

  if (!isToolUIPart(part)) return null;
  const name = getToolName(part);
  const approvalId = part.state === "approval-requested" ? part.approval?.id : undefined;

  if (approvalId) {
    return (
      <div className="w-full max-w-[90%] space-y-2 rounded-xl border border-primary/40 bg-card p-3 text-sm">
        <p className="font-medium">{toolTitle(name)}?</p>
        <p className="text-muted-foreground">{describeInput(part.input)}</p>
        <div className="flex gap-2">
          <Button className="h-11 flex-1 md:h-8 md:flex-none" onClick={() => onApproval(approvalId, true)}>
            Yes, do it
          </Button>
          <Button variant="outline" className="h-11 flex-1 md:h-8 md:flex-none" onClick={() => onApproval(approvalId, false)}>
            No
          </Button>
        </div>
      </div>
    );
  }

  if (part.state === "output-available") {
    const output = (part.output ?? {}) as { message?: unknown; error?: unknown };
    if (typeof output.error === "string") {
      return <p className="max-w-[90%] text-sm text-destructive">{output.error}</p>;
    }
    if (typeof output.message === "string") {
      return (
        <p className="flex max-w-[90%] items-start gap-1.5 text-sm text-muted-foreground">
          <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{output.message}</span>
        </p>
      );
    }
    return null;
  }

  if (part.state === "output-error") {
    return <p className="max-w-[90%] text-sm text-destructive">{part.errorText}</p>;
  }

  if (part.state === "output-denied") {
    return <p className="max-w-[90%] text-sm text-muted-foreground">Not changed.</p>;
  }

  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {toolTitle(name)}…
    </p>
  );
}
