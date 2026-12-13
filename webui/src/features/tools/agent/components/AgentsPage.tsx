"use client";

// src/features/tools/agent/components/AgentsPage.tsx
/** Agents page: pick or create an agent, chat with it, and review the audit log. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { deleteAgent, deleteAgentChat, loadAgentState, loadAgentThread, respondToApproval, sendAgentMessage } from "../actions";
import { blankDraft, draftFromAgent } from "../lib/agent-model";
import { formatUpdated } from "../lib/thread-model";
import type { Agent, AgentDraft, AgentMessage, AgentState, AgentThread, AgentTurnResult, PendingApproval } from "../types";
import { AgentChat } from "./AgentChat";
import { AgentEditorDialog } from "./AgentEditorDialog";
import { AuditPanel } from "./AuditPanel";

export function AgentsPage() {
  const [state, setState] = useState<AgentState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [pending, setPending] = useState<PendingApproval | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<AgentDraft | null>(null);
  const [editorStored, setEditorStored] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    loadAgentState().then((result) => {
      if (!active) return;
      if (result.ok) setState(result.data);
      else setLoadError(result.error);
    });
    return () => {
      active = false;
    };
  }, []);

  const agents = useMemo(() => state?.agents ?? [], [state]);
  const selected: Agent | null = agents.find((agent) => agent.id === selectedId) ?? null;
  const chats: AgentThread[] = useMemo(
    () => (state && selected ? state.threads.filter((thread) => thread.agentId === selected.id) : []),
    [state, selected],
  );

  const applyTurn = useCallback((result: AgentTurnResult) => {
    setThreadId(result.thread.id);
    setMessages(result.messages);
    setPending(result.pending);
    setState((prev) =>
      prev ? { ...prev, threads: [result.thread, ...prev.threads.filter((t) => t.id !== result.thread.id)] } : prev,
    );
  }, []);

  const selectAgent = (id: string) => {
    if (busy) return;
    setSelectedId(id);
    setThreadId(null);
    setMessages([]);
    setPending(null);
    setError(null);
  };

  const openChat = async (id: string) => {
    if (!selected || busy) return;
    setError(null);
    const result = await loadAgentThread(selected.id, id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    applyTurn(result.data);
  };

  const newChat = () => {
    if (busy) return;
    setThreadId(null);
    setMessages([]);
    setPending(null);
    setError(null);
  };

  const send = async (text: string) => {
    if (!selected || busy) return;
    setBusy(true);
    setError(null);
    const result = await sendAgentMessage({ agentId: selected.id, threadId, text });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    applyTurn(result.data);
  };

  const answer = async (decision: { type: "approve"; args?: Record<string, unknown> } | { type: "deny" }) => {
    if (!selected || !threadId || !pending || busy) return;
    setBusy(true);
    setError(null);
    const result = await respondToApproval({ agentId: selected.id, threadId, callId: pending.callId, decision });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    applyTurn(result.data);
  };

  const removeChat = async () => {
    if (!threadId || busy) return;
    if (!window.confirm("Delete this chat? Its messages will be removed.")) return;
    const result = await deleteAgentChat(threadId);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setState((prev) => (prev ? { ...prev, threads: prev.threads.filter((t) => t.id !== threadId) } : prev));
    newChat();
  };

  const removeAgent = async (agent: Agent) => {
    if (!window.confirm(`Delete "${agent.name}" and its chats?`)) return;
    const result = await deleteAgent(agent.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setState(result.data);
    if (selectedId === agent.id) selectAgent("");
    toast.success("Agent deleted.");
  };

  const openEditor = (agent: Agent | null) => {
    setEditorStored(
      agent ? Object.fromEntries(agent.servers.map((server) => [server.id, server.hasToken])) : {},
    );
    setEditor(agent ? draftFromAgent(agent) : blankDraft());
  };

  if (loadError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{loadError}</AlertDescription>
      </Alert>
    );
  }
  if (!state) return <p className="text-sm text-muted-foreground">Loading agents…</p>;

  return (
    <div className="mx-auto w-full max-w-6xl">
      <Tabs defaultValue="agents">
        <TabsList>
          <TabsTrigger value="agents">Agents</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>

        <TabsContent value="agents" className="pt-4">
          {agents.length === 0 ? (
            <Card className="mx-auto max-w-lg text-center">
              <CardHeader>
                <CardTitle>No agents yet</CardTitle>
                <CardDescription>An agent can use your MCP server tools. You approve the sensitive ones.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => openEditor(null)}>
                  <Plus className="size-4" /> New agent
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
              <div className="space-y-4">
                <Button className="w-full" onClick={() => openEditor(null)}>
                  <Plus className="size-4" /> New agent
                </Button>
                <ul className="space-y-2">
                  {agents.map((agent) => (
                    <li key={agent.id}>
                      <button
                        type="button"
                        onClick={() => selectAgent(agent.id)}
                        className={`w-full rounded-md border p-3 text-left ${agent.id === selectedId ? "border-primary bg-muted" : "hover:bg-muted/60"}`}
                      >
                        <span className="block truncate text-sm font-medium">{agent.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {agent.description || `${agent.servers.length} server${agent.servers.length === 1 ? "" : "s"}`}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {selected ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEditor(selected)} aria-label="Agent settings">
                        <Pencil className="size-3.5" /> Settings
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => removeAgent(selected)} aria-label="Delete agent">
                        <Trash2 className="size-3.5" /> Delete agent
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" onClick={newChat} disabled={busy}>
                      New chat
                    </Button>
                  </div>

                  {chats.length > 0 && (
                    <ul className="flex flex-wrap gap-2" aria-label="Chats">
                      {chats.map((thread) => (
                        <li key={thread.id}>
                          <Button
                            variant={thread.id === threadId ? "default" : "outline"}
                            size="sm"
                            onClick={() => openChat(thread.id)}
                            disabled={busy}
                            title={formatUpdated(thread.updatedAt)}
                          >
                            {thread.title}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <AgentChat
                    key={selected.id}
                    agentName={selected.name}
                    messages={messages}
                    pending={pending}
                    busy={busy}
                    error={error}
                    hasThread={threadId !== null}
                    onSend={send}
                    onApprove={(args) => answer({ type: "approve", args })}
                    onDeny={() => answer({ type: "deny" })}
                    onDeleteChat={removeChat}
                  />
                </div>
              ) : (
                <p className="self-center text-center text-sm text-muted-foreground">Choose an agent to start a chat.</p>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="pt-4">
          <AuditPanel />
        </TabsContent>
      </Tabs>

      {editor && (
        <AgentEditorDialog
          initial={editor}
          storedTokens={editorStored}
          onClose={() => setEditor(null)}
          onSaved={(next, savedId) => {
            setState(next);
            setEditor(null);
            if (savedId) selectAgent(savedId);
            toast.success("Agent saved.");
          }}
        />
      )}
    </div>
  );
}
