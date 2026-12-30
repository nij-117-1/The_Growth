// src/features/agent-builder/components/a2a/a2a-agents-manager.tsx
/**
 * A2A agent list with add, refresh, chat, and remove actions. Agents come in as
 * props from the A2A page; mutations refresh the page through revalidatePath.
 * Below lg the table becomes cards, and connected agents are shown above the add form.
 */
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { addA2AAgentAction, refreshA2AAgentAction, removeA2AAgentAction } from "../../actions/a2a-agent-actions";
import type { A2AAgentConfig } from "../../lib/a2a-agent-store";
import { TwoTapDeleteButton } from "../two-tap-delete-button";

interface A2AAgentsManagerProps {
  agents: A2AAgentConfig[];
  /** Adding, refreshing, and removing are for administrators. */
  canManage: boolean;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: an empty state that says what a remote agent is and what to do next, for both administrators and other users.
export function A2AAgentsManager({ agents, canManage }: A2AAgentsManagerProps) {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, startAdding] = useTransition();
  const [error, setError] = useState("");
  const [, startRowAction] = useTransition();

  function add() {
    if (!address.trim()) return;
    setError("");
    startAdding(async () => {
      const result = await addA2AAgentAction(address);
      if (result.ok) {
        toast.success("A2A agent added");
        setAddress("");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  function refresh(agent: A2AAgentConfig) {
    setBusyId(agent.id);
    startRowAction(async () => {
      const result = await refreshA2AAgentAction(agent.id);
      setBusyId(null);
      if (result.ok) {
        toast.success(`${agent.name} refreshed`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function remove(agent: A2AAgentConfig) {
    setBusyId(agent.id);
    startRowAction(async () => {
      const result = await removeA2AAgentAction(agent.id);
      setBusyId(null);
      if (result.ok) {
        toast.success("A2A agent removed");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      {canManage && (
        <Card className="min-w-0 shrink-0">
          <CardHeader>
            <CardTitle>Add an A2A agent</CardTitle>
            <CardDescription className="wrap-anywhere">
              Enter the address where the agent runs, such as http://localhost:8000. The agent card is read from
              /.well-known/agent-card.json.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                add();
              }}
            >
              <Input
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="http://localhost:8000"
                aria-label="A2A agent address"
                className="h-11 text-base md:h-8 md:text-sm"
                inputMode="url"
                enterKeyHint="go"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={adding}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "a2a-error" : undefined}
              />
              <Button type="submit" className="h-11 md:h-8" disabled={adding || !address.trim()}>
                {adding ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
                Add agent
              </Button>
            </form>
            {error && (
              <p id="a2a-error" role="alert" className="mt-2 text-sm text-destructive">
                {error}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* With agents connected, chatting is the main task on small screens. */}
      <Card className={cn("min-w-0 shrink-0", agents.length > 0 && "max-lg:order-first")}>
        <CardHeader>
          <CardTitle>Connected agents</CardTitle>
          <CardDescription>
            {agents.length === 0
              ? canManage
                ? "None yet. Add one above. Once its card loads, it appears here and you can chat with it like a built-in agent."
                : "None yet. An administrator adds remote agents. Until then, your own agents are ready to chat."
              : `${agents.length} agent${agents.length === 1 ? "" : "s"} available on the chat page.`}
          </CardDescription>
        </CardHeader>
        {agents.length === 0 && (
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p className="text-xs">
              Example: an agent that runs on a server at <span className="font-mono text-foreground">http://localhost:8000</span> publishes its card at
              <span className="font-mono text-foreground"> /.well-known/agent-card.json</span>. Its skills then show here.
            </p>
            <Button variant="outline" className="h-11 md:h-8" asChild>
              <Link href="/chat/agents">Chat with your agents</Link>
            </Button>
          </CardContent>
        )}
        {agents.length > 0 && (
          <CardContent>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:hidden">
              {agents.map((agent) => {
                const busy = busyId === agent.id;
                return (
                  <li key={agent.id} className="min-w-0 space-y-3 rounded-lg border p-3 sm:p-4">
                    <div className="min-w-0">
                      <h3 className="font-medium wrap-anywhere">{agent.name}</h3>
                      <p className="line-clamp-2 text-sm text-muted-foreground wrap-anywhere">{agent.description || "No description"}</p>
                      <p className="mt-1 break-all text-xs text-muted-foreground">{agent.endpointUrl}</p>
                    </div>
                    {agent.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {agent.skills.map((skill) => (
                          <Badge key={skill.id || skill.name} variant="outline" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                            {skill.name || skill.id}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <details className="text-sm">
                      <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        Details
                      </summary>
                      <div className="space-y-2 text-muted-foreground wrap-anywhere">
                        {agent.description && <p>{agent.description}</p>}
                        {agent.skills.map((skill) => (
                          <p key={skill.id || skill.name}>
                            <span className="font-medium text-foreground">{skill.name || skill.id}</span>
                            {skill.description && `: ${skill.description}`}
                          </p>
                        ))}
                        <p className="text-xs" suppressHydrationWarning>
                          Version {agent.version || "—"} · Updated {new Date(agent.updatedAt).toLocaleString()}
                        </p>
                      </div>
                    </details>
                    <div className={cn("grid gap-2", canManage && "grid-cols-[1fr_auto_auto]")}>
                      <Button className="h-11" asChild>
                        <Link href={`/chat/agents?agent=${agent.id}`}>
                          <MessageSquare aria-hidden="true" />
                          Chat
                        </Link>
                      </Button>
                      {canManage && (
                        <>
                          <Button variant="outline" className="size-11 px-0" onClick={() => refresh(agent)} disabled={busy}>
                            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
                            <span className="sr-only">Refresh</span>
                          </Button>
                          <TwoTapDeleteButton label={agent.name} busy={busy} onConfirm={() => remove(agent)} compact className="md:min-h-11 md:min-w-11" />
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Skills</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agents.map((agent) => {
                  const busy = busyId === agent.id;
                  return (
                    <TableRow key={agent.id}>
                      <TableCell className="max-w-xs">
                        <div className="font-medium">{agent.name}</div>
                        <div className="truncate text-xs text-muted-foreground">{agent.description || "No description"}</div>
                        <div className="text-xs text-muted-foreground" suppressHydrationWarning>
                          Version {agent.version || "—"} · Updated {new Date(agent.updatedAt).toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-56 truncate text-muted-foreground">{agent.endpointUrl}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {agent.skills.length === 0 && <span className="text-muted-foreground">—</span>}
                          {agent.skills.map((skill) => (
                            <Badge key={skill.id || skill.name} variant="outline" title={skill.description}>
                              {skill.name || skill.id}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/chat/agents?agent=${agent.id}`}>
                              <MessageSquare aria-hidden="true" />
                              Chat
                            </Link>
                          </Button>
                          {canManage && (
                            <>
                              <Button variant="outline" size="sm" onClick={() => refresh(agent)} disabled={busy}>
                                {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
                                Refresh
                              </Button>
                              <TwoTapDeleteButton label={agent.name} busy={busy} onConfirm={() => remove(agent)} compact />
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
