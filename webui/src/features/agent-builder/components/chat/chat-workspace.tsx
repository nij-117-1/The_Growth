// src/features/agent-builder/components/chat/chat-workspace.tsx
/**
 * Conversation workspace for the chat page: agent picker and history on the
 * left, the active conversation on the right. The selected agent and thread
 * live in the URL (?agent=&thread=) so a refresh reopens the same chat.
 */
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  createChatThread,
  deleteChatThread,
  listChatThreads,
} from "../../actions/chat-actions";
import type { AgentConfig } from "../../lib/agent-store";
import type { ChatThread } from "../../lib/chat-threads";
import { ChatHeader } from "./chat-header";
import { MemoryDialog } from "./memory-dialog";
import { ChatSidebar } from "./chat-sidebar";
import { Conversation } from "./conversation";

/** A saved agent (kind "agent") or a connected A2A agent (kind "a2a"). A2A agents have no memory or tool approvals of their own. */
export type ChatAgentOption = Pick<AgentConfig, "id" | "name" | "model" | "memoryEnabled"> & { kind: "agent" | "a2a" };
type AgentOption = ChatAgentOption;

const NO_THREADS: ChatThread[] = [];

function chatUrl(agentId: string, threadId?: string) {
  const params = new URLSearchParams({ agent: agentId });
  if (threadId) params.set("thread", threadId);
  return `?${params.toString()}`;
}

function ChatWorkspaceContent({ agents, noAgentsHint }: { agents: AgentOption[]; noAgentsHint: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const agentId = searchParams.get("agent") ?? "";
  const threadId = searchParams.get("thread") ?? "";
  const activeAgent = agents.find((agent) => agent.id === agentId);

  const [threadState, setThreadState] = useState<{ agentId: string; items: ChatThread[] } | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const threadsReady = threadState?.agentId === agentId;
  const threads = threadsReady ? threadState.items : NO_THREADS;
  const activeThread = threads.find((thread) => thread.id === threadId);

  const refreshThreads = useCallback(async (id: string) => {
    const items = await listChatThreads(id);
    setThreadState({ agentId: id, items });
  }, []);

  useEffect(() => {
    if (!agentId) return;
    let cancelled = false;
    listChatThreads(agentId)
      .then((items) => {
        if (!cancelled) setThreadState({ agentId, items });
      })
      .catch((error) => {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Failed to load conversations");
      });
    return () => {
      cancelled = true;
    };
  }, [agentId]);

  // Open the most recent conversation when the agent has one but the URL names none.
  useEffect(() => {
    if (!agentId || !threadsReady || threadId || threads.length === 0) return;
    router.replace(chatUrl(agentId, threads[0].id), { scroll: false });
  }, [agentId, threadId, threadsReady, threads, router]);

  function selectAgent(id: string) {
    router.push(chatUrl(id), { scroll: false });
  }

  function selectThread(id: string) {
    router.push(chatUrl(agentId, id), { scroll: false });
    setHistoryOpen(false);
  }

  async function newThread() {
    if (!agentId) return;
    try {
      const thread = await createChatThread(agentId);
      setThreadState((current) =>
        current?.agentId === agentId ? { agentId, items: [thread, ...current.items] } : current,
      );
      router.push(chatUrl(agentId, thread.id), { scroll: false });
      setHistoryOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create conversation");
    }
  }

  async function removeThread(id: string) {
    try {
      await deleteChatThread(agentId, id);
      setThreadState((current) =>
        current?.agentId === agentId
          ? { agentId, items: current.items.filter((thread) => thread.id !== id) }
          : current,
      );
      if (id === threadId) router.replace(chatUrl(agentId), { scroll: false });
      toast.success("Conversation deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete conversation");
    }
  }

  const sidebar = (
    <ChatSidebar
      agents={agents}
      threads={threads}
      selectedAgent={agentId}
      selectedThread={threadId}
      onAgentChange={selectAgent}
      onSelectThread={selectThread}
      onDeleteThread={removeThread}
      onNewThread={newThread}
    />
  );

  return (
    <>
      <div className="flex h-[calc(100svh-7rem)] min-h-[480px] overflow-hidden rounded-xl border bg-background shadow-sm">
        <aside className="hidden w-72 shrink-0 overflow-hidden border-r md:flex lg:w-80">{sidebar}</aside>

        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <ChatHeader
            title={activeThread?.title ?? activeAgent?.name ?? "Agent chat"}
            agentName={activeAgent?.name}
            hasAgent={Boolean(activeAgent)}
            onOpenHistory={() => setHistoryOpen(true)}
            onNewThread={newThread}
            onOpenMemory={activeAgent?.kind === "agent" ? () => setMemoryOpen(true) : undefined}
          />
          {activeAgent?.kind === "agent" && (
            <MemoryDialog
              key={activeAgent.id}
              agentId={activeAgent.id}
              agentName={activeAgent.name}
              enabled={activeAgent.memoryEnabled}
              open={memoryOpen}
              onOpenChange={setMemoryOpen}
            />
          )}

          {activeAgent && threadId ? (
            <Conversation
              key={`${agentId}:${threadId}`}
              agentId={agentId}
              threadId={threadId}
              agentName={activeAgent.name}
              onMessageSent={() => refreshThreads(agentId).catch(() => undefined)}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-muted/10 px-6 text-center">
              {!activeAgent ? (
                <>
                  <MessageSquare className="size-7 text-muted-foreground/60" aria-hidden="true" />
                  <p className="text-sm font-medium">Choose an agent</p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    {agents.length === 0 ? noAgentsHint : "Select an agent to view and start conversations."}
                  </p>
                </>
              ) : !threadsReady ? (
                <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
              ) : (
                <>
                  <MessageSquare className="size-7 text-muted-foreground/60" aria-hidden="true" />
                  <p className="text-sm font-medium">No conversation selected</p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    Choose a conversation from history or start a fresh one.
                  </p>
                  <Button size="sm" onClick={newThread}>
                    Start new chat
                  </Button>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="left" className="w-[min(22rem,90vw)] gap-0 p-0 md:hidden">
          <SheetHeader className="sr-only">
            <SheetTitle>Conversation history</SheetTitle>
            <SheetDescription>Select an agent or conversation.</SheetDescription>
          </SheetHeader>
          {sidebar}
        </SheetContent>
      </Sheet>
    </>
  );
}

const DEFAULT_NO_AGENTS_HINT = "No agents yet. Create one on the setup page first.";

export function ChatWorkspace({ agents, noAgentsHint = DEFAULT_NO_AGENTS_HINT }: { agents: AgentOption[]; noAgentsHint?: string }) {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100svh-7rem)] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <ChatWorkspaceContent agents={agents} noAgentsHint={noAgentsHint} />
    </Suspense>
  );
}
