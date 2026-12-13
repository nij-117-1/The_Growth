"use client";

// src/features/tools/agent/components/AgentEditorDialog.tsx
/** Create or edit an agent: basics, model, MCP servers, and the approval policy for each tool. */
import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { discoverAgentTools, saveAgentDraft } from "../actions";
import { MAX_STEPS_LIMIT, NAME_LIMIT, newId } from "../lib/agent-model";
import type { AgentDraft, AgentState, ToolListing, ToolMode } from "../types";
import { ToolPolicyEditor } from "./ToolPolicyEditor";

interface Props {
  initial: AgentDraft;
  /** Tokens already stored on the server, keyed by server id. Never the token itself. */
  storedTokens: Record<string, boolean>;
  onClose: () => void;
  onSaved: (state: AgentState, agentId: string) => void;
}

export function AgentEditorDialog({ initial, storedTokens, onClose, onSaved }: Props) {
  const [draft, setDraft] = useState<AgentDraft>(initial);
  const [listings, setListings] = useState<ToolListing[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (changes: Partial<AgentDraft>) => setDraft((prev) => ({ ...prev, ...changes }));

  const updateServer = (id: string, changes: Partial<AgentDraft["servers"][number]>) =>
    patch({ servers: draft.servers.map((s) => (s.id === id ? { ...s, ...changes } : s)) });

  const loadTools = async () => {
    setBusy(true);
    setError(null);
    const result = await discoverAgentTools({ agentId: draft.id, servers: draft.servers });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setListings(result.data);
    toast.success(`Found ${result.data.length} tool${result.data.length === 1 ? "" : "s"}.`);
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    const result = await saveAgentDraft(draft);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const savedId = draft.id ?? result.data.agents[result.data.agents.length - 1]?.id ?? "";
    onSaved(result.data, savedId);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{draft.id ? "Agent settings" : "New agent"}</DialogTitle>
          <DialogDescription>Saved on your account. The chat model and key come from Settings &gt; AI.</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <section className="space-y-4">
            <h3 className="text-sm font-semibold">Basics</h3>
            <div className="space-y-2">
              <Label htmlFor="agent-name">Name</Label>
              <Input
                id="agent-name"
                maxLength={NAME_LIMIT}
                value={draft.name}
                onChange={(event) => patch({ name: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="agent-description">Description (optional)</Label>
              <Input id="agent-description" value={draft.description} onChange={(event) => patch({ description: event.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="agent-prompt">System prompt</Label>
              <Textarea id="agent-prompt" rows={5} value={draft.systemPrompt} onChange={(event) => patch({ systemPrompt: event.target.value })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-1">
                <Label htmlFor="agent-model">Model (optional)</Label>
                <Input
                  id="agent-model"
                  placeholder="Chat model from AI settings"
                  value={draft.model}
                  onChange={(event) => patch({ model: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agent-temperature">Temperature</Label>
                <Input
                  id="agent-temperature"
                  type="number"
                  step="0.1"
                  min={0}
                  max={2}
                  value={draft.temperature}
                  onChange={(event) => patch({ temperature: Number(event.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agent-max-steps">Max steps</Label>
                <Input
                  id="agent-max-steps"
                  type="number"
                  min={1}
                  max={MAX_STEPS_LIMIT}
                  value={draft.maxSteps}
                  onChange={(event) => patch({ maxSteps: Number(event.target.value) })}
                />
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">MCP servers</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => patch({ servers: [...draft.servers, { id: newId(), name: "", url: "", token: "" }] })}
                aria-label="Add server"
              >
                <Plus className="size-3.5" /> Add server
              </Button>
            </div>
            {draft.servers.length === 0 && (
              <p className="text-sm text-muted-foreground">No servers. The agent will only answer without tools.</p>
            )}
            {draft.servers.map((server, index) => (
              <div key={server.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_2fr]">
                <div className="space-y-1">
                  <Label htmlFor={`server-name-${server.id}`}>Name</Label>
                  <Input
                    id={`server-name-${server.id}`}
                    placeholder={`Server ${index + 1}`}
                    value={server.name}
                    onChange={(event) => updateServer(server.id, { name: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`server-url-${server.id}`}>URL</Label>
                  <Input
                    id={`server-url-${server.id}`}
                    placeholder="https://example.com/mcp"
                    value={server.url}
                    onChange={(event) => updateServer(server.id, { url: event.target.value })}
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor={`server-token-${server.id}`}>Bearer token (optional)</Label>
                  <Input
                    id={`server-token-${server.id}`}
                    type="password"
                    autoComplete="off"
                    placeholder={storedTokens[server.id] ? "Saved on the server. Leave blank to keep it." : "Paste a token"}
                    value={server.token}
                    onChange={(event) => updateServer(server.id, { token: event.target.value })}
                  />
                </div>
                <div className="flex justify-end sm:col-span-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Remove server"
                    onClick={() => patch({ servers: draft.servers.filter((s) => s.id !== server.id) })}
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Tools and approvals</h3>
              <Button variant="outline" size="sm" onClick={loadTools} disabled={busy || draft.servers.length === 0}>
                <RefreshCw className="size-3.5" /> Load tools
              </Button>
            </div>
            <ToolPolicyEditor
              listings={listings ?? []}
              policy={draft.policy}
              defaultMode={draft.defaultMode}
              onChange={(policy: Record<string, ToolMode>, defaultMode: ToolMode) => patch({ policy, defaultMode })}
            />
          </section>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save agent"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
