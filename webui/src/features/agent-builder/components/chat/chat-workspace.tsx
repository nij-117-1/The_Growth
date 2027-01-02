// src/features/agent-builder/components/chat/chat-workspace.tsx
/**
 * Chat page: history on the left, the active conversation on the right. The
 * selected agent and conversation live in the URL (?agent=&thread=) so a refresh
 * reopens the same chat. Editing or regenerating a message opens a new branch
 * of the conversation, and the workspace moves between the versions of a message.
 */
"use client";

import { saveChatSettings } from "../../actions/chat-extras-actions";
import type { FormField } from "../../lib/start-form";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { chatHeightRef, useIsPhone } from "@/hooks/usePhoneViewport";
import {
  branchChatThread,
  createChatThread,
  deleteChatThread,
  listChatThreads,
  loadChatMessages,
  renameChatThread,
} from "../../actions/chat-actions";
import type { ChatSettingField, FollowUp } from "../../prebuilt/types";
import type { AgentConfig } from "../../lib/agent-store";
import { versionSetAt } from "../../lib/chat-branches";
import { downloadText, exportFileName, threadToMarkdown } from "../../lib/chat-export";
import type { ChatThread } from "../../lib/chat-threads";
import { placeKey, placeLabel, type PlaceOption, type SessionPlace } from "@/features/sessions/lib/session-place";
import { useBackLayer } from "../use-back-layer";
import { ChatHeader } from "./chat-header";
import { ChatSidebar } from "./chat-sidebar";
import { Conversation } from "./conversation";
import { MemoryDialog } from "./memory-dialog";
import { NewChat } from "./new-chat";
import { TurnOnButton } from "./turn-on-button";
import { ReplacedLink } from "./replaced-link";

/** A saved agent (kind "agent") or a connected A2A agent (kind "a2a"). A2A agents have no memory, tool approvals, or branching. */
export type ChatAgentOption = Pick<AgentConfig, "id" | "name" | "model" | "memoryEnabled"> & {
  kind: "agent" | "a2a";
  /** What the agent is for, shown under its greeting. */
  description?: string;
  /** Example prompts for an empty chat, written by the agent's owner. */
  starters?: string[];
  /** Asked before a new chat starts. */
  startForm?: FormField[];
  /** Defined in code and switched on per user. */
  prebuilt?: boolean;
  /** A prebuilt agent the user switched off. Its conversations are read-only. */
  disabled?: boolean;
  /** Set when it was merged into another agent: only its old chats remain. */
  replacedBy?: { id: string; name: string };
  /** The user's own agent. */
  personal?: boolean;
  /** Talk-only agent with no tools. Shows a Persona badge. */
  persona?: boolean;
  /** Reads each finished reply aloud. */
  autoSpeak?: boolean;
  /** Per-chat settings the agent asks for. */
  settings?: ChatSettingField[];
  followUps?: FollowUp[];
  keyConcepts?: boolean;
  math?: boolean;
  /** When a saved agent was last edited. */
  updatedAt?: string;
};

/** Where the history sidebar is shown on desktop. "auto" shows it from 1280 px, as the default. */
type SidebarPref = "auto" | "open" | "closed";

const SIDEBAR_VISIBLE: Record<SidebarPref, string> = {
  auto: "xl:flex",
  open: "md:flex",
  closed: "",
};

type AgentOption = ChatAgentOption;

const NO_THREADS: ChatThread[] = [];

const findHere = (threads: ChatThread[], place: SessionPlace | undefined) =>
  place ? threads.find((thread) => placeKey(thread.place) === placeKey(place)) : threads[0];

function chatUrl(agentId: string, threadId?: string, place?: SessionPlace) {
  const params = new URLSearchParams({ agent: agentId });
  if (threadId) params.set("thread", threadId);
  if (place) {
    params.set("skill", place.skillId);
    if (place.subskillId) params.set("sub", place.subskillId);
  }
  return `?${params.toString()}`;
}

/** Marks the phone chat list as open in the URL, so the browser's back button closes it. */
const HISTORY_PARAM = "&panel=history";

interface PendingSend {
  threadId: string;
  text: string;
}

function ChatWorkspaceContent({ agents, defaultAgentId, canEditAgents, places }: { agents: AgentOption[]; defaultAgentId: string; canEditAgents: boolean; places: PlaceOption[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const agentId = searchParams.get("agent") ?? "";
  const threadId = searchParams.get("thread") ?? "";
  const activeAgent = agents.find((agent) => agent.id === agentId);
  // ?skill=&sub= comes from a skill page. A remote agent cannot be told the place.
  const skillParam = searchParams.get("skill");
  const subParam = searchParams.get("sub");
  const remote = activeAgent?.kind === "a2a";
  const urlPlace = useMemo<SessionPlace | undefined>(
    () => (skillParam && !remote ? { skillId: skillParam, subskillId: subParam } : undefined),
    [skillParam, subParam, remote],
  );
  const supportsBranching = activeAgent?.kind === "agent";

  const [threadState, setThreadState] = useState<{ agentId: string; items: ChatThread[] } | null>(null);
  const isPhone = useIsPhone();
  const historyInUrl = searchParams.get("panel") === "history";
  const historyOpen = isPhone && historyInUrl;
  const [memoryOpen, setMemoryOpen] = useState(false);
  const memoryLayer = useBackLayer(() => setMemoryOpen(false));
  const [sidebarPref, setSidebarPref] = useState<SidebarPref>("auto");
  // The top bar's slot for the canvas controls. Set by the header's ref, read by the conversation.
  const [controlsSlot, setControlsSlot] = useState<HTMLElement | null>(null);
  const [pendingSend, setPendingSend] = useState<PendingSend | null>(null);
  const threadsReady = threadState?.agentId === agentId;
  const threads = threadsReady ? threadState.items : NO_THREADS;
  const activeThread = threads.find((thread) => thread.id === threadId);
  // The open conversation says where it belongs; before one is open, the link does.
  const place = threadId ? activeThread?.place : urlPlace;
  // With a place in the link, only its conversations are opened automatically.
  const firstHere = findHere(threads, urlPlace);
  const parentThread = activeThread?.parentThreadId
    ? threads.find((thread) => thread.id === activeThread.parentThreadId)
    : undefined;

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

  // Plain chat opens ready to use: the user's default agent, without a picking step.
  useEffect(() => {
    if (agentId) return;
    const fallback = agents.find((agent) => agent.id === defaultAgentId && !agent.disabled) ?? agents.find((agent) => !agent.disabled);
    if (fallback) router.replace(chatUrl(fallback.id), { scroll: false });
  }, [agentId, agents, defaultAgentId, router]);

  // Open the most recent conversation when the agent has one but the URL names none.
  useEffect(() => {
    if (!agentId || !threadsReady || threadId || !firstHere) return;
    router.replace(chatUrl(agentId, firstHere.id) + (historyInUrl ? HISTORY_PARAM : ""), { scroll: false });
  }, [agentId, threadId, threadsReady, firstHere, historyInUrl, router]);

  // A native history entry: nothing is refetched, and useSearchParams still follows it.
  function openHistory() {
    window.history.pushState(null, "", `${chatUrl(agentId, threadId, threadId ? undefined : urlPlace)}${HISTORY_PARAM}`);
  }

  const openMemory =
    activeAgent?.kind === "agent"
      ? () => {
          if (isPhone) memoryLayer.enter();
          setMemoryOpen(true);
        }
      : undefined;

  // Leaving the chat list for a conversation replaces its history entry instead of stacking on it.
  function goTo(url: string) {
    if (historyInUrl) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  }

  function selectAgent(id: string) {
    // Switching agent stays on the same skill and subskill.
    goTo(chatUrl(id, undefined, place));
  }

  function selectThread(id: string) {
    goTo(chatUrl(agentId, id));
  }

  async function newThread() {
    if (!agentId) return;
    try {
      const thread = await createChatThread(agentId, place);
      setThreadState((current) =>
        current?.agentId === agentId ? { agentId, items: [thread, ...current.items] } : current,
      );
      goTo(chatUrl(agentId, thread.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create conversation");
    }
  }

  /** The first message of an agent with no conversations yet: create one, then send into it. */
  async function startWith(text: string, settings?: Record<string, string>) {
    try {
      const thread = await createChatThread(agentId, place);
      if (settings && Object.keys(settings).length > 0) {
        const saved = await saveChatSettings(agentId, thread.id, settings);
        if (!saved.ok) toast.error(saved.error);
      }
      setThreadState((current) => (current?.agentId === agentId ? { agentId, items: [thread, ...current.items] } : current));
      setPendingSend({ threadId: thread.id, text });
      router.replace(chatUrl(agentId, thread.id), { scroll: false });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start the conversation");
    }
  }

  const branch = useCallback(
    async (userOrdinal: number, text: string) => {
      if (!agentId || !threadId) return;
      try {
        const created = await branchChatThread(agentId, threadId, userOrdinal);
        setThreadState((current) =>
          current?.agentId === agentId ? { agentId, items: [created, ...current.items] } : current,
        );
        setPendingSend({ threadId: created.id, text });
        router.push(chatUrl(agentId, created.id), { scroll: false });
        refreshThreads(agentId).catch(() => undefined);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not create a branch");
      }
    },
    [agentId, threadId, refreshThreads, router],
  );

  const clearPending = useCallback(() => setPendingSend(null), []);

  const versionsFor = useCallback(
    (userOrdinal: number) => (activeThread ? versionSetAt(activeThread, threads, userOrdinal) : null),
    [activeThread, threads],
  );

  async function removeThread(id: string) {
    try {
      await deleteChatThread(agentId, id);
      setThreadState((current) =>
        current?.agentId === agentId
          ? { agentId, items: current.items.filter((thread) => thread.id !== id) }
          : current,
      );
      if (id === threadId) router.replace(chatUrl(agentId) + (historyInUrl ? HISTORY_PARAM : ""), { scroll: false });
      toast.success("Conversation deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete conversation");
    }
  }

  async function renameThread(id: string, title: string) {
    try {
      const updated = await renameChatThread(agentId, id, title);
      setThreadState((current) =>
        current?.agentId === agentId
          ? { agentId, items: current.items.map((thread) => (thread.id === id ? { ...thread, title: updated.title } : thread)) }
          : current,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not rename the conversation");
    }
  }

  async function exportThread() {
    if (!agentId || !threadId || !activeAgent) return;
    try {
      const history = await loadChatMessages(agentId, threadId);
      const content = threadToMarkdown({
        title: activeThread?.title ?? "",
        agentName: activeAgent.name,
        messages: history.messages,
        concepts: history.concepts,
        exportedAt: new Date().toISOString(),
      });
      downloadText(exportFileName(activeThread?.title ?? ""), content);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not export the conversation");
    }
  }

  // Hides or shows the history list. "auto" means shown from 1280 px, so the toggle flips whatever is on screen.
  function toggleSidebar() {
    const shown =
      sidebarPref === "open" ||
      (sidebarPref === "auto" && window.matchMedia("(min-width: 1280px)").matches);
    setSidebarPref(shown ? "closed" : "open");
  }

  const sidebar = (
    <ChatSidebar
      agentId={agentId}
      threads={threads}
      selectedThread={threadId}
      hasAgent={Boolean(activeAgent)}
      onSelectThread={selectThread}
      onDeleteThread={removeThread}
      onRenameThread={renameThread}
      onNewThread={newThread}
    />
  );

  return (
    <>
      {/* On phones the height follows the visible screen, so the composer stays above the keyboard. */}
      <div ref={chatHeightRef} className="flex h-full overflow-hidden bg-background max-md:h-[var(--chat-height,100%)] md:[@media(min-height:610px)]:min-h-[480px]">
        <aside aria-label="Conversation history" className={`hidden w-72 shrink-0 border-r lg:w-80 ${SIDEBAR_VISIBLE[sidebarPref]}`}>{sidebar}</aside>

        <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <ChatHeader
            agents={agents}
            activeAgentId={agentId}
            title={activeThread?.title ?? ""}
            parentTitle={parentThread ? parentThread.title : undefined}
            onOpenParent={parentThread ? () => selectThread(parentThread.id) : undefined}
            onAgentChange={selectAgent}
            place={place && { label: placeLabel(place, places), href: `/dashboardv2/skills/${place.skillId}?tab=agents` }}
            onLeavePlace={() => goTo(chatUrl(agentId))}
            onOpenHistory={openHistory}
            onNewThread={newThread}
            onOpenMemory={openMemory}
            hasConversation={Boolean(activeAgent && threadId)}
            onExport={activeAgent && activeThread ? exportThread : undefined}
            onToggleSidebar={toggleSidebar}
            controlsRef={setControlsSlot}
            editHref={
              activeAgent?.personal
                ? `/agent-builder/setup?edit=${activeAgent.id}`
                : canEditAgents && activeAgent?.kind === "agent" && !activeAgent.prebuilt
                  ? `/agent-builder/setup/${activeAgent.id}`
                  : undefined
            }
          />
          {activeAgent?.kind === "agent" && (
            <MemoryDialog
              key={`memory-${activeAgent.id}`}
              agentId={activeAgent.id}
              agentName={activeAgent.name}
              personal={Boolean(activeAgent.personal)}
              open={memoryOpen}
              onOpenChange={(open) => (open ? setMemoryOpen(true) : memoryLayer.leave())}
            />
          )}

          {activeAgent && threadId ? (
            <Conversation
              key={`${agentId}:${threadId}`}
              agentId={agentId}
              threadId={threadId}
              agentName={activeAgent.name}
              agentDescription={activeAgent.description}
              agentModel={activeAgent.kind === "a2a" ? "a remote agent" : activeAgent.model}
              starters={activeAgent.starters}
              startForm={activeAgent.startForm}
              settingFields={activeAgent.settings}
              followUps={activeAgent.followUps}
              autoSpeak={activeAgent.autoSpeak}
              keyConcepts={activeAgent.keyConcepts}
              math={activeAgent.math}
              supportsBranching={supportsBranching && !activeAgent.disabled}
              turnedOff={activeAgent.disabled}
              replacedBy={activeAgent.replacedBy}
              updatedNote={Boolean(activeAgent.updatedAt && activeThread && activeAgent.updatedAt > activeThread.createdAt)}
              onMessageSent={() => refreshThreads(agentId).catch(() => undefined)}
              onBranch={branch}
              versionsFor={versionsFor}
              onOpenVersion={selectThread}
              pendingText={pendingSend?.threadId === threadId ? pendingSend.text : undefined}
              onPendingSent={clearPending}
              onOpenMemory={openMemory}
              onWorkspaceOpen={() => {
                if (window.matchMedia("(max-width: 1535px)").matches) setSidebarPref("closed");
              }}
              controlsSlot={controlsSlot}
            />
          ) : activeAgent && threadsReady && !threadId && !firstHere && !activeAgent.disabled && (!activeAgent.settings || activeAgent.startForm?.length) ? (
            <NewChat key={`new-${activeAgent.id}`} agent={activeAgent} onSend={startWith} />
          ) : (
            <div className="flex flex-1 flex-col items-center gap-3 overflow-y-auto px-4 py-8 text-center [justify-content:safe_center] md:px-6">
              {!activeAgent && agentId ? (
                <>
                  <MessageSquare className="size-7 text-muted-foreground/60" aria-hidden="true" />
                  <p className="text-sm font-medium">This agent is not available</p>
                  <p className="max-w-sm text-xs text-muted-foreground">It was deleted or turned off. Pick another one above.</p>
                  <Button asChild variant="outline" className="h-11 md:h-9">
                    <Link href="/agent-builder/setup">Manage agents</Link>
                  </Button>
                </>
              ) : !activeAgent || !threadsReady ? (
                <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
              ) : (
                <>
                  <MessageSquare className="size-7 text-muted-foreground/60" aria-hidden="true" />
                  <p className="text-sm font-medium">No conversation selected</p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    Choose a conversation from history or start a fresh one.
                  </p>
                  {activeAgent.replacedBy ? (
                    <ReplacedLink agent={activeAgent.replacedBy} />
                  ) : activeAgent.disabled ? (
                    <TurnOnButton agentId={activeAgent.id} />
                  ) : (
                    <Button size="sm" className="max-md:h-11 max-md:px-5 max-md:text-base" onClick={newThread}>
                      Start new chat
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Phones: the conversation list is its own full screen. */}
      <Sheet open={historyOpen} onOpenChange={(open) => !open && window.history.back()}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="gap-0 p-0 data-[side=left]:w-full data-[side=left]:sm:max-w-none md:hidden"
        >
          <div className="flex h-14 shrink-0 items-center gap-1 border-b px-1.5">
            <Button variant="ghost" size="icon" className="size-11" onClick={() => window.history.back()} aria-label="Back to chat">
              <ArrowLeft />
            </Button>
            <div className="min-w-0">
              <SheetTitle>Chats</SheetTitle>
              <SheetDescription className={activeAgent ? "truncate text-xs" : "sr-only"}>
                {activeAgent ? activeAgent.name : "Select a conversation."}
              </SheetDescription>
            </div>
          </div>
          <div className="min-h-0 flex-1">{sidebar}</div>
        </SheetContent>
      </Sheet>
    </>
  );
}

// Adopted design (design-lab, 2027-01-02). Differs on purpose: canvas, cards and diagrams share one resizable "Workspace" panel with tabs; their switches and Memory sit in a "Tools" menu; the header has no model pill, and the header "New chat" stays visible beside the list too.
// Adopted design (design-lab, 2026-12-30). Differs on purpose: an agent with no model shows a setup step with a link to AI settings in place of the example prompts and start form, and the composer keeps the draft but cannot send (house style would show the composer as ready); the note under the composer says why.
export function ChatWorkspace({
  agents,
  defaultAgentId = "",
  canEditAgents = false,
  places = [],
}: {
  agents: AgentOption[];
  /** Opened when the URL names no agent. Falls back to the first one. */
  defaultAgentId?: string;
  /** Adds an "Edit agent" link for saved agents. */
  canEditAgents?: boolean;
  /** The user's skills, for naming a conversation's place. */
  places?: PlaceOption[];
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <ChatWorkspaceContent agents={agents} defaultAgentId={defaultAgentId} canEditAgents={canEditAgents} places={places} />
    </Suspense>
  );
}
