/**
 * One list of agents with search: the user's own, then those shared with everyone. Anyone can
 * chat and manage their own; only administrators change shared ones. With no agents yet, it explains
 * the three steps. Server data comes in as props from the setup page.
 */
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Activity, Copy, MessageSquare, MoreHorizontal, Pencil, Plus, Search, Sparkles, Trash2, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsPhone } from "@/hooks/usePhoneViewport";
import { VoiceInput } from "@/features/voice";
import { relativeTime } from "@/lib/utils";
import { deleteAgentAction, duplicateAgentAction } from "../actions/agent-actions";
import type { PublicAgent } from "../lib/agent-store";
import { INSTRUCTION_TEMPLATES } from "../lib/instruction-templates";
import type { PersonalAgent } from "../lib/personal-model";
import { savePersonalAgent } from "../actions/personal-actions";
import { PersonalCard } from "./personal/personal-agents";
import { PersonalEditorDialog } from "./personal/personal-editor-dialog";
import { SkillsButton } from "./skills-button";
import { TwoTapDeleteButton } from "./two-tap-delete-button";

/** Per-agent facts for the signed-in user: the last chat, and whether the agent's model profile changed since it was saved. */
export interface AgentActivity {
  lastChatAt: string | null;
  profileChanged: boolean;
}

interface AgentsManagerProps {
  agents: PublicAgent[];
  activity: Record<string, AgentActivity>;
  /** Only administrators create, edit, duplicate, delete, and see traces of shared agents. */
  isAdmin: boolean;
  personal: PersonalAgent[];
  defaultAgentId: string;
  /** Opens this personal agent's editor on arrival, for the "Edit agent" link in chat. */
  editId?: string;
  /** Starts the list on one filter, for example "personas" from the chat room form. */
  view?: string;
}

/** Which agents the list shows. Personas are agents marked talk-only, for chat rooms. */
type AgentFilter = "all" | "personas" | "agents";
const FILTERS: { value: AgentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "personas", label: "Personas" },
  { value: "agents", label: "Agents" },
];

/** A search box is only worth its space once the list is long. */
const SEARCH_FROM = 6;
const STEPS = [
  ["Describe it", "Give it a name and tell it what to do, in plain words."],
  ["Test it", "Try it beside the form and adjust until the answers are right."],
  ["Use it", "Save, then chat with it."],
];

function abilities(agent: PublicAgent): string[] {
  const count = (n: number, word: string) => (n ? `${n} ${word}${n === 1 ? "" : "s"}` : "");
  return [
    count(agent.mcpServers.reduce((sum, server) => sum + server.tools.length, 0), "tool"),
    count(agent.skills.length, "skill"),
    count(agent.subAgentIds.length, "helper"),
    agent.memoryEnabled ? "Memory" : "",
  ].filter(Boolean);
}

export function AgentsManager({ agents, activity, isAdmin, personal, defaultAgentId, editId, view }: AgentsManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<PersonalAgent | "new" | null>(() => personal.find((agent) => agent.id === editId) ?? null);
  const [startAsPersona, setStartAsPersona] = useState(false);
  const [filter, setFilter] = useState<AgentFilter>(() => (view === "personas" || view === "agents" ? view : "all"));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Phones keep delete in the card menu; this holds the agent whose first tap armed it.
  const [armedId, setArmedId] = useState<string | null>(null);
  const isPhone = useIsPhone();
  const [, startTransition] = useTransition();

  const search = query.trim().toLowerCase();
  const total = agents.length + personal.length;
  const personaCount = agents.filter((agent) => agent.persona).length + personal.filter((agent) => agent.persona).length;
  const wantsKind = (isPersona: boolean | undefined) => filter === "all" || (filter === "personas") === (isPersona === true);
  const visible = agents.filter(
    (agent) => wantsKind(agent.persona) && (!search || [agent.name, agent.model, agent.description].some((value) => value.toLowerCase().includes(search))),
  );
  const visiblePersonal = personal.filter(
    (agent) => wantsKind(agent.persona) && (!search || [agent.name, agent.model, agent.description].some((value) => value.toLowerCase().includes(search))),
  );

  function closeEditor() {
    setEditing(null);
    setStartAsPersona(false);
    if (editId) router.replace("/agent-builder/setup", { scroll: false });
  }

  function openNew(persona: boolean) {
    setStartAsPersona(persona);
    setEditing("new");
  }

  // Administrators say who the agent is for; everyone else can only make their own.
  const createButtons = (
    <>
      <Button asChild variant="secondary" className="h-11 flex-1 md:h-9 md:flex-none">
        <Link href="/agent-builder/setup/build">
          <Sparkles aria-hidden="true" />
          Build with AI
        </Link>
      </Button>
      <Button variant="outline" className="h-11 flex-1 md:h-9 md:flex-none" onClick={() => openNew(true)}>
        <UsersRound aria-hidden="true" />
        New persona
      </Button>
      {isAdmin ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-11 flex-1 md:h-9 md:flex-none">
              <Plus aria-hidden="true" />
              New agent
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-md:min-w-52">
            <DropdownMenuItem className="min-h-11 md:min-h-8" onSelect={() => setEditing("new")}>
              Only for me
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
              <Link href="/agent-builder/setup/new">For everyone (tools, skills, memory)</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button className="h-11 flex-1 md:h-9 md:flex-none" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          New agent
        </Button>
      )}
    </>
  );

  const editor = editing !== null && (
    <PersonalEditorDialog
      key={editing === "new" ? "new" : editing.id}
      persona={editing === "new" ? null : editing}
      startAsPersona={startAsPersona}
      onCancel={closeEditor}
      onSave={async (draft) => {
        const result = await savePersonalAgent(editing === "new" ? null : editing.id, draft).catch(() => ({
          ok: false as const,
          error: "Could not reach the server. Try again.",
        }));
        if (!result.ok) return result.error;
        toast.success(editing === "new" ? "Agent created." : "Agent saved.");
        closeEditor();
        return null;
      }}
    />
  );

  // The two-tap delete is the confirmation, so this runs only after the second tap.
  function handleDelete(agent: PublicAgent) {
    setBusyId(agent.id);
    startTransition(async () => {
      const result = await deleteAgentAction(agent.id);
      setBusyId(null);
      if (result.ok) {
        toast.success(`${agent.name} deleted`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function duplicate(agent: PublicAgent) {
    setBusyId(agent.id);
    startTransition(async () => {
      const result = await duplicateAgentAction(agent.id);
      setBusyId(null);
      if (result.ok) {
        toast.success("Copy created");
        router.push(`/agent-builder/setup/${result.id}`);
      } else {
        toast.error(result.error);
      }
    });
  }

  if (total === 0) {
    return (
      <div className="space-y-6 rounded-xl border border-dashed p-4 md:p-6">
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="space-y-1">
              <p className="font-medium">{index + 1}. {title}</p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-2 max-md:flex-col max-md:items-stretch">
          {createButtons}
          {isAdmin && (
            <>
              <span className="text-sm text-muted-foreground max-md:text-center">or start from</span>
              {INSTRUCTION_TEMPLATES.slice(1).map((template) => (
                <Button key={template.label} asChild variant="outline" className="h-11 md:h-9">
                  <Link href={`/agent-builder/setup/new?template=${encodeURIComponent(template.label)}`}>{template.label}</Link>
                </Button>
              ))}
            </>
          )}
        </div>
        {editor}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 max-md:contents">
        {total >= SEARCH_FROM ? (
          <div className="relative w-full sm:max-w-sm max-md:sticky max-md:top-[calc(4rem+env(safe-area-inset-top))] max-md:z-20 max-md:max-w-none max-md:bg-background max-md:py-2">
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
        ) : (
          <p className="text-sm text-muted-foreground">{total} agent{total === 1 ? "" : "s"}</p>
        )}
        <div role="group" aria-label="Show" className="flex gap-1 rounded-md border p-1">
          {FILTERS.map((option) => {
            const count = option.value === "personas" ? personaCount : option.value === "agents" ? total - personaCount : total;
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={filter === option.value ? "secondary" : "ghost"}
                aria-pressed={filter === option.value}
                className="h-9 md:h-7"
                onClick={() => setFilter(option.value)}
              >
                {option.label} <span className="text-muted-foreground">{count}</span>
              </Button>
            );
          })}
        </div>
        {/* A bar in the thumb zone on phones. */}
        <div className="flex gap-2 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:bg-background max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:max-md:px-6 md:ml-auto md:border-0 md:p-0">
          {createButtons}
        </div>
      </div>

      {visible.length + visiblePersonal.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {search
            ? `No ${filter === "all" ? "agents" : FILTERS.find((f) => f.value === filter)?.label.toLowerCase()} match "${query.trim()}".`
            : filter === "personas"
              ? "No personas yet. A persona only talks, with no tools, and can join chat rooms. Create one with New persona."
              : filter === "agents"
                ? "No agents without the persona mark yet."
                : "No agents yet."}
        </p>
      )}

      <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {visiblePersonal.map((agent) => (
          <PersonalCard key={agent.id} agent={agent} isDefault={agent.id === defaultAgentId} onEdit={() => setEditing(agent)} />
        ))}
        {visible.map((agent) => {
          const facts = activity[agent.id];
          return (
            <li key={agent.id} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
              {/* On phones the whole text block opens the editor. */}
              <div className="relative space-y-1">
                <h2 className="truncate font-semibold max-md:line-clamp-2 max-md:whitespace-normal max-md:break-words">
                  {isAdmin ? (
                    <Link href={`/agent-builder/setup/${agent.id}`} className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:after:absolute max-md:after:inset-0">
                      {agent.name}
                    </Link>
                  ) : (
                    agent.name
                  )}
                </h2>
                <p className="line-clamp-2 text-sm text-muted-foreground max-md:break-words">{agent.description || "No description yet"}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline">Everyone</Badge>
                {agent.persona && <Badge variant="secondary">Persona</Badge>}
                <Badge variant="secondary" className="max-w-full">
                  <span className="truncate">{agent.model}</span>
                </Badge>
                {abilities(agent).map((ability) => (
                  <Badge key={ability} variant="outline">{ability}</Badge>
                ))}
              </div>
              {isAdmin && facts?.profileChanged && (
                <p className="text-xs text-amber-700 dark:text-amber-400">Its model profile changed. Edit and save to update.</p>
              )}
              <p className="mt-auto text-xs text-muted-foreground">
                {facts?.lastChatAt ? `You chatted ${relativeTime(facts.lastChatAt)}` : "You have not chatted with it yet"}
              </p>
              <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                <Button asChild className="h-11 flex-1 md:h-8 md:flex-none">
                  <Link href={`/chat/agents?agent=${agent.id}`} aria-label={`Chat with ${agent.name}`}>
                    <MessageSquare aria-hidden="true" />
                    Chat
                  </Link>
                </Button>
                <SkillsButton agentId={agent.id} name={agent.name} />
                {isAdmin && (
                  <>
                    <Button asChild variant="outline" className="h-11 flex-1 max-md:hidden md:h-8 md:flex-none">
                      <Link href={`/agent-builder/setup/${agent.id}`} aria-label={`Edit ${agent.name}`}>
                        <Pencil aria-hidden="true" />
                        Edit
                      </Link>
                    </Button>
                    <div className="ml-auto flex items-center gap-1">
                      <DropdownMenu onOpenChange={(open) => !open && setArmedId(null)}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`More actions for ${agent.name}`} disabled={busyId === agent.id}>
                            <MoreHorizontal aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="max-md:min-w-52">
                          {isPhone && (
                            <DropdownMenuItem asChild className="min-h-11">
                              <Link href={`/agent-builder/setup/${agent.id}`}>
                                <Pencil aria-hidden="true" />
                                Edit
                              </Link>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
                            <Link href={`/agent-builder/setup/build?agent=${agent.id}`}>
                              <Sparkles aria-hidden="true" />
                              Edit as cards
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="min-h-11 md:min-h-8" onSelect={() => duplicate(agent)}>
                            <Copy aria-hidden="true" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
                            <Link href={`/agent-builder/traces?agent=${agent.id}`}>
                              <Activity aria-hidden="true" />
                              View traces
                            </Link>
                          </DropdownMenuItem>
                          {isPhone && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                className="min-h-11"
                                onSelect={(event) => {
                                  if (armedId === agent.id) {
                                    handleDelete(agent);
                                    return;
                                  }
                                  // First tap: keep the menu open and ask for the second.
                                  event.preventDefault();
                                  setArmedId(agent.id);
                                }}
                              >
                                <Trash2 aria-hidden="true" />
                                {armedId === agent.id ? "Tap again to delete" : "Delete"}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <TwoTapDeleteButton label={agent.name} busy={busyId === agent.id} onConfirm={() => handleDelete(agent)} compact className="max-md:hidden" />
                    </div>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {/* Room for the fixed "New agent" bar. */}
      <div className="h-14 md:hidden" aria-hidden="true" />
      {editor}
    </div>
  );
}
