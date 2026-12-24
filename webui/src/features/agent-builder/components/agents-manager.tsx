// src/features/agent-builder/components/agents-manager.tsx
/**
 * Agent list with search, a table or card view, and create, edit, and delete
 * actions. Each agent has a Chat action, so a new agent can be tried at once.
 * Phone cards show every action with its label. The table keeps Chat and Edit
 * visible, moves Traces into a menu, and uses an icon for the two-tap delete.
 * Server data comes in as props from the setup page; mutations refresh it through
 * revalidatePath.
 */
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Activity, LayoutGrid, List, MessageSquare, MoreHorizontal, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VoiceInput } from "@/features/voice";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { relativeTime } from "@/lib/utils";
import { deleteAgentAction } from "../actions/agent-actions";
import type { PublicAgent } from "../lib/agent-store";
import { AgentFormDialog, type AgentModelChoices } from "./agent-form-dialog";
import { TwoTapDeleteButton } from "./two-tap-delete-button";

/** Per-agent facts for the signed-in user: the last chat, and whether the agent's model profile changed since it was saved. */
export interface AgentActivity {
  lastChatAt: string | null;
  profileChanged: boolean;
}

interface AgentsManagerProps {
  agents: PublicAgent[];
  /** The signed-in user's model profiles and the admin shared key, for the model picker. */
  models: AgentModelChoices;
  activity: Record<string, AgentActivity>;
  /** Traces are for administrators only, so the link appears only for them. */
  canViewTraces: boolean;
}

type ViewMode = "table" | "cards";

/** Phone cards: full-width labelled buttons. */
const CARD_ACTION = "h-11 flex-1 md:h-8 md:flex-none";
/** Table rows: compact labelled buttons. */
const ROW_ACTION = "h-8";

function lastChatLabel(activity: AgentActivity | undefined): string {
  return activity?.lastChatAt ? relativeTime(activity.lastChatAt) : "Never";
}

export function AgentsManager({ agents, models, activity, canViewTraces }: AgentsManagerProps) {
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

  // The two-tap delete is the confirmation, so this runs only after the second tap.
  function handleDelete(agent: PublicAgent) {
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

  function renderCardActions(agent: PublicAgent) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className={CARD_ACTION}>
          <Link href={`/chat?agent=${agent.id}`} aria-label={`Chat with ${agent.name}`}>
            <MessageSquare aria-hidden="true" />
            Chat
          </Link>
        </Button>
        {canViewTraces && (
          <Button asChild variant="outline" className={CARD_ACTION}>
            <Link href={`/agent-builder/traces?agent=${agent.id}`} aria-label={`View traces for ${agent.name}`}>
              <Activity aria-hidden="true" />
              Traces
            </Link>
          </Button>
        )}
        <Button variant="outline" className={CARD_ACTION} onClick={() => openEdit(agent)}>
          <Pencil aria-hidden="true" />
          Edit
        </Button>
        <TwoTapDeleteButton
          label={agent.name}
          busy={deletingId === agent.id}
          onConfirm={() => handleDelete(agent)}
          className={CARD_ACTION}
        />
      </div>
    );
  }

  function renderRowActions(agent: PublicAgent) {
    return (
      <div className="flex items-center justify-end gap-2">
        <Button asChild variant="outline" className={ROW_ACTION}>
          <Link href={`/chat?agent=${agent.id}`} aria-label={`Chat with ${agent.name}`}>
            <MessageSquare aria-hidden="true" />
            Chat
          </Link>
        </Button>
        <Button variant="outline" className={ROW_ACTION} onClick={() => openEdit(agent)}>
          <Pencil aria-hidden="true" />
          Edit
        </Button>
        {canViewTraces && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`More actions for ${agent.name}`}>
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/agent-builder/traces?agent=${agent.id}`} aria-label={`View traces for ${agent.name}`}>
                  <Activity aria-hidden="true" />
                  View traces
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <TwoTapDeleteButton
          label={agent.name}
          busy={deletingId === agent.id}
          onConfirm={() => handleDelete(agent)}
          compact
        />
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
                : `${agents.length} agent${agents.length === 1 ? "" : "s"} available on the Chat page.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {agents.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-6">
              <p className="text-sm text-muted-foreground">
                An agent has its own instructions and model. Create one, then start a chat with it.
              </p>
              <Button className="h-11 md:h-8" onClick={openCreate}>
                <Plus aria-hidden="true" />
                Create your first agent
              </Button>
            </div>
          ) : visible.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No agents match &quot;{query.trim()}&quot;.</p>
          ) : (
            <>
              <div className={view === "table" ? "hidden md:block" : "hidden"}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Sub-agents</TableHead>
                      <TableHead>Your last chat</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((agent) => {
                      const facts = activity[agent.id];
                      return (
                        <TableRow key={agent.id}>
                          <TableCell className="font-medium">{agent.name}</TableCell>
                          <TableCell>
                            <div className="flex flex-col items-start gap-1">
                              <Badge variant="secondary">{agent.model}</Badge>
                              {facts?.profileChanged && (
                                <span className="text-xs text-amber-700 dark:text-amber-400">
                                  Profile changed. Edit and save to update.
                                </span>
                              )}
                            </div>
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
                          <TableCell className="whitespace-nowrap text-muted-foreground">{lastChatLabel(facts)}</TableCell>
                          <TableCell>{renderRowActions(agent)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <ul className={view === "table" ? "grid gap-3 md:hidden" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
                {visible.map((agent) => {
                  const facts = activity[agent.id];
                  return (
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
                        {facts?.profileChanged && (
                          <p className="text-xs text-amber-700 dark:text-amber-400">
                            Profile changed. Edit and save to update.
                          </p>
                        )}
                        <p className="truncate text-muted-foreground" title={agent.baseUrl}>
                          {agent.baseUrl}
                        </p>
                        <p className="text-muted-foreground">
                          MCP servers: {agent.mcpServers.length} · Sub-agents: {agent.subAgentIds.length}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Your last chat: {lastChatLabel(facts)} · Updated {new Date(agent.updatedAt).toLocaleString()}
                        </p>
                        <div className="mt-auto pt-2">{renderCardActions(agent)}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </CardContent>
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
