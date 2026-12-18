// src/features/agent-builder/components/agents-manager.tsx
/**
 * Agent list with search, a table or card view, and create, edit, and delete
 * actions. Server data comes in as props from the setup page; mutations
 * refresh it through revalidatePath.
 */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteAgentAction } from "../actions/agent-actions";
import type { PublicAgent } from "../lib/agent-store";
import { AgentFormDialog, type AgentModelChoices } from "./agent-form-dialog";

interface AgentsManagerProps {
  agents: PublicAgent[];
  /** The signed-in user's model profiles and the admin shared key, for the model picker. */
  models: AgentModelChoices;
}

type ViewMode = "table" | "cards";

export function AgentsManager({ agents, models }: AgentsManagerProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PublicAgent | undefined>(undefined);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<ViewMode>("table");
  const [, startTransition] = useTransition();

  const search = query.trim().toLowerCase();
  const visible = search
    ? agents.filter((agent) =>
        [agent.name, agent.model, agent.baseUrl, agent.description].some((value) =>
          value.toLowerCase().includes(search),
        ),
      )
    : agents;

  function openCreate() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openEdit(agent: PublicAgent) {
    setEditing(agent);
    setDialogOpen(true);
  }

  function handleDelete(agent: PublicAgent) {
    if (!window.confirm(`Delete "${agent.name}"? Its chat history stays in storage.`)) return;

    setDeletingId(agent.id);
    startTransition(async () => {
      const result = await deleteAgentAction(agent.id);
      setDeletingId(null);
      if (result.ok) {
        toast.success("Agent deleted");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function renderActions(agent: PublicAgent) {
    return (
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="h-11 flex-1 max-sm:w-11 max-sm:flex-none max-sm:px-0 md:h-8 md:flex-none" onClick={() => openEdit(agent)}>
          <Pencil aria-hidden="true" />
          <span className="max-sm:sr-only">Edit</span>
        </Button>
        <Button
          variant="outline"
          className="h-11 flex-1 max-sm:w-11 max-sm:flex-none max-sm:px-0 md:h-8 md:flex-none"
          onClick={() => handleDelete(agent)}
          disabled={deletingId === agent.id}
        >
          {deletingId === agent.id ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 aria-hidden="true" />
          )}
          <span className="max-sm:sr-only">Delete</span>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <VoiceInput
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search agents"
            className="h-11 pl-9 text-base md:h-9 md:text-sm"
            aria-label="Search agents"
          />
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="hidden items-center rounded-md border p-1 md:flex" role="group" aria-label="View">
            <Button
              variant={view === "table" ? "secondary" : "ghost"}
              size="icon-sm"
              onClick={() => setView("table")}
              aria-pressed={view === "table"}
              aria-label="Table view"
            >
              <List aria-hidden="true" />
            </Button>
            <Button
              variant={view === "cards" ? "secondary" : "ghost"}
              size="icon-sm"
              onClick={() => setView("cards")}
              aria-pressed={view === "cards"}
              aria-label="Card view"
            >
              <LayoutGrid aria-hidden="true" />
            </Button>
          </div>
          <Button className="h-11 flex-1 sm:flex-none md:h-8" onClick={openCreate}>
            <Plus aria-hidden="true" />
            New agent
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Saved agents</CardTitle>
          <CardDescription>
            {agents.length === 0
              ? "No agents yet. Create one to start chatting."
              : search
                ? `${visible.length} of ${agents.length} agent${agents.length === 1 ? "" : "s"} match.`
                : `${agents.length} agent${agents.length === 1 ? "" : "s"} available on the chat page.`}
          </CardDescription>
        </CardHeader>
        {agents.length > 0 && (
          <CardContent>
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No agents match &quot;{query.trim()}&quot;.</p>
            ) : (
              <>
              <div className={view === "table" ? "hidden md:block" : "hidden"}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Base URL</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Sub-agents</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((agent) => (
                    <TableRow key={agent.id}>
                      <TableCell className="font-medium">{agent.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{agent.model}</Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">
                        {agent.baseUrl}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">
                        {agent.description || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {agent.subAgentIds.length === 0 && <span className="text-muted-foreground">—</span>}
                          {agent.subAgentIds.map((subId) => (
                            <Badge key={subId} variant="outline">
                              {agents.find((candidate) => candidate.id === subId)?.name ?? "Removed"}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {new Date(agent.updatedAt).toLocaleString()}
                      </TableCell>
                      <TableCell>{renderActions(agent)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
              <ul className={view === "table" ? "grid gap-3 md:hidden" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
                {visible.map((agent) => (
                  <li key={agent.id} className="flex flex-col rounded-lg border p-4">
                    <div className="space-y-1">
                      <h3 className="truncate font-medium">{agent.name}</h3>
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {agent.description || "No description"}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-1 flex-col gap-3 text-sm">
                      <Badge variant="secondary" className="w-fit max-w-full truncate">
                        {agent.model}
                      </Badge>
                      <p className="truncate text-muted-foreground" title={agent.baseUrl}>
                        {agent.baseUrl}
                      </p>
                      <p className="text-muted-foreground">
                        MCP servers: {agent.mcpServers.length} · Sub-agents: {agent.subAgentIds.length}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Updated {new Date(agent.updatedAt).toLocaleString()}
                      </p>
                      <div className="mt-auto pt-2">{renderActions(agent)}</div>
                    </div>
                  </li>
                ))}
              </ul>
              </>
            )}
          </CardContent>
        )}
      </Card>

      <AgentFormDialog
        key={editing?.id ?? "new"}
        agent={editing}
        agents={agents}
        models={models}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) router.refresh();
        }}
      />
    </>
  );
}
