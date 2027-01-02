/**
 * The page where an agent is built: the form, split into tabs, and a live test beside it. On
 * small screens the test is one more tab, and on phones it fills the screen. Every tab stays
 * mounted, so hidden fields are still saved. Saves through saveAgentAction. API keys and tool tokens never reach the
 * browser, so blank secrets keep the saved ones.
 */
"use client";

import type { FormField } from "../../lib/start-form";
import { StartFormField } from "./start-form-field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { Loader2, MessageSquare, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SHARED_PROFILE_ID, SHARED_PROFILE_NAME, type AiProfileView } from "@/features/ai/types";
import { chatHeightRef } from "@/hooks/usePhoneViewport";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";
import { saveAgentAction } from "../../actions/agent-actions";
import { useUnsavedGuard } from "../../hooks/use-unsaved-guard";
import type { PublicAgent, SkillConfig } from "../../lib/agent-store";
import { INSTRUCTION_TEMPLATES } from "../../lib/instruction-templates";
import { KEEP_CURRENT_MODEL } from "../../lib/model-choice";
import { MarkdownEditor } from "../markdown-editor";
import { PromptAssist } from "../prompt-assist";
import { McpServersField } from "../mcp-servers-field";
import { SkillsField, type SkillRow } from "../skills-field";
import { CardsField } from "./cards-field";
import { TestPanel } from "./test-panel";

/** The user's model profiles and whether the admin shared key is set. Keys never reach the browser. */
export interface AgentModelChoices {
  profiles: AiProfileView[];
  defaultId: string | null;
  sharedConfigured: boolean;
}

/** Values a new agent starts with, for example from a template or a Studio item. */
export interface AgentSeed {
  instructions?: string;
  description?: string;
  skills?: SkillConfig[];
}

interface AgentEditorProps {
  agent?: PublicAgent;
  seed?: AgentSeed;
  /** Other saved agents that can be picked as sub-agents. */
  candidates: Pick<PublicAgent, "id" | "name" | "description">[];
  models: AgentModelChoices;
  prompts: { name: string; content: string }[];
  skillLibrary: SkillConfig[];
  /** The agent's model profile was edited after the agent was saved. */
  profileChanged?: boolean;
}

function initialChoice(agent: PublicAgent | undefined, models: AgentModelChoices): string {
  if (agent) return KEEP_CURRENT_MODEL;
  if (models.defaultId) return models.defaultId;
  if (models.profiles[0]) return models.profiles[0].id;
  return models.sharedConfigured ? SHARED_PROFILE_ID : "";
}

function toSkill({ name, description, instructions }: SkillRow): SkillConfig {
  return { name, description, instructions };
}

function starterList(text: string) {
  return text.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 4);
}

const SECTIONS = [
  { id: "setup", label: "Setup" },
  { id: "opening", label: "Opening" },
  { id: "abilities", label: "Abilities" },
  { id: "tools", label: "Tools" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

/** One tab's fields. Hidden rather than removed, so nothing typed in it is lost. */
function Panel({ id, open, children }: { id: SectionId; open: boolean; children: ReactNode }) {
  return (
    <section id={`agent-${id}`} aria-label={SECTIONS.find((section) => section.id === id)?.label} hidden={!open} className="min-w-0 space-y-5 rounded-xl border bg-card p-4 sm:p-5">
      {children}
    </section>
  );
}

function SwitchRow({ label, help, checked, disabled, onChange }: { label: string; help: string; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-3 text-sm has-disabled:cursor-default">
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        <span className="block text-muted-foreground">{help}</span>
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

export function AgentEditor({ agent, seed, candidates, models, prompts, skillLibrary, profileChanged }: AgentEditorProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(agent?.name ?? "");
  const [description, setDescription] = useState(agent?.description ?? seed?.description ?? "");
  const [profileId, setProfileId] = useState(() => initialChoice(agent, models));
  const [instructions, setInstructions] = useState(agent?.instructions ?? seed?.instructions ?? "");
  const [starters, setStarters] = useState(agent?.starters?.join("\n") ?? "");
  const [startForm, setStartForm] = useState<FormField[]>(agent?.startForm ?? []);
  const [memory, setMemory] = useState(agent?.memoryEnabled ?? false);
  const [profile, setProfile] = useState(agent?.profileEnabled ?? false);
  const [dashboard, setDashboard] = useState(agent?.dashboardEnabled ?? false);
  const [canvas, setCanvas] = useState(agent?.canvasEnabled ?? false);
  const [diagrams, setDiagrams] = useState(agent?.diagramEnabled ?? false);
  const [cardsOn, setCardsOn] = useState(agent?.cardsEnabled ?? false);
  const [persona, setPersona] = useState(agent?.persona ?? false);
  const [chatRoomEligible, setChatRoomEligible] = useState(agent?.chatRoomEligible ?? false);
  const [cards, setCards] = useState<string[]>(() => (agent?.cards ?? []).map((card) => JSON.stringify(card, null, 2)));
  const [subAgentIds, setSubAgentIds] = useState<string[]>(agent?.subAgentIds ?? []);
  const [skills, setSkills] = useState<SkillRow[]>(() =>
    (agent?.skills ?? seed?.skills ?? []).map((skill, index) => ({ ...skill, id: `saved-${index}` })),
  );
  const [dirty, setDirty] = useState(Boolean(seed));
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [section, setSection] = useState<SectionId>("setup");
  // Only matters below the large breakpoint, where the test is not beside the form.
  const [testing, setTesting] = useState(false);
  const [serverCount, setServerCount] = useState(agent?.mcpServers.length ?? 0);
  const hasTools = (agent?.mcpServers.length ?? 0) > 0;
  const hasChoices = models.profiles.length > 0 || models.sharedConfigured;
  useUnsavedGuard(dirty && !pending);
  const buildScroll = useRef(0);

  /** On phones each tab is its own screen: it opens at the top, the form where it was left. */
  function show(next: SectionId | "test") {
    const phone = window.matchMedia("(max-width: 767.98px)").matches;
    if (phone && !testing) buildScroll.current = window.scrollY;
    const back = testing && next === section;
    setTesting(next === "test");
    if (next !== "test") setSection(next);
    if (phone) requestAnimationFrame(() => window.scrollTo(0, next === "test" ? 0 : back ? buildScroll.current : 0));
  }

  const errors = {
    name: submitted && !name.trim() ? "Give your agent a name." : "",
    profile: submitted && !profileId ? "Choose a model profile." : "",
    instructions: submitted && !instructions.trim() ? "Tell the agent what to do." : "",
  };

  function edit<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setDirty(true);
      setSaveError("");
    };
  }

  function insertPrompt(text: string) {
    edit(setInstructions)(instructions.trim() ? `${instructions.trimEnd()}\n\n${text}` : text);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setSaveError("");
    const missing = !name.trim() ? "agent-name" : !profileId ? "agent-model-profile" : !instructions.trim() ? "agent-instructions" : "";
    if (missing) {
      setSection("setup");
      setTesting(false);
      setSaveError("Fill in the marked fields to save.");
      requestAnimationFrame(() => document.getElementById(missing)?.focus());
      return;
    }

    // Only the MCP field writes a hidden input. Everything else comes from state.
    const formData = new FormData(event.currentTarget);
    if (agent) formData.set("id", agent.id);
    formData.set("name", name);
    formData.set("description", description);
    formData.set("profileId", profileId);
    formData.set("instructions", instructions);
    formData.set("starters", starters);
    formData.set("startForm", JSON.stringify(startForm));
    formData.set("skills", JSON.stringify(skills.map(toSkill)));
    formData.delete("subAgentIds");
    subAgentIds.forEach((id) => formData.append("subAgentIds", id));
    if (memory) formData.set("memoryEnabled", "on");
    else formData.delete("memoryEnabled");
    if (profile) formData.set("profileEnabled", "on");
    else formData.delete("profileEnabled");
    if (dashboard) formData.set("dashboardEnabled", "on");
    else formData.delete("dashboardEnabled");
    if (canvas) formData.set("canvasEnabled", "on");
    else formData.delete("canvasEnabled");
    if (diagrams) formData.set("diagramEnabled", "on");
    else formData.delete("diagramEnabled");
    if (persona) formData.set("persona", "on");
    else formData.delete("persona");
    if (chatRoomEligible || persona) formData.set("chatRoomEligible", "on");
    else formData.delete("chatRoomEligible");
    if (cardsOn) formData.set("cardsEnabled", "on");
    else formData.delete("cardsEnabled");
    formData.delete("cards");
    for (const card of cards) formData.append("cards", card);

    startTransition(async () => {
      try {
        const result = await saveAgentAction(formData);
        if (!result.ok) {
          setSaveError(result.error);
          return;
        }
        setDirty(false);
        setSubmitted(false);
        toast.success(agent ? "Agent saved" : "Agent created", {
          action: { label: "Open in Chat", onClick: () => router.push(`/chat/agents?agent=${result.id}`) },
        });
        if (agent) router.refresh();
        else router.replace(`/agent-builder/setup/${result.id}`);
      } catch {
        setSaveError("Could not save. Check your connection and try again. Your changes are still here.");
      }
    });
  }

  const skipped = [hasTools ? "tools" : "", subAgentIds.length ? "sub-agents" : "", memory ? "memory" : "", canvas ? "canvas" : "", cardsOn ? "cards" : ""].filter(Boolean);

  // What each tab holds, so nothing switched on is hidden out of sight.
  const counts: Record<SectionId, number> = {
    setup: 0,
    opening: starterList(starters).length + startForm.length,
    abilities: (persona ? [persona] : [memory, profile, dashboard, canvas, diagrams, cardsOn, chatRoomEligible]).filter(Boolean).length,
    tools: persona ? 0 : serverCount + skills.length + subAgentIds.length,
  };

  return (
    <div className="space-y-4">
      <div className={cn("flex flex-wrap items-center justify-between gap-2 max-md:flex-nowrap", testing && "max-md:hidden")}>
        <div className="min-w-0">
          {/* The breadcrumb above the page is the way back to My agents. */}
          <h1 className="text-xl font-semibold tracking-tight max-md:line-clamp-2 md:truncate md:text-2xl">{agent ? agent.name : "New agent"}</h1>
        </div>
        {agent && (
          <Button asChild variant="outline" className="h-11 md:h-8">
            <Link href={`/chat/agents?agent=${agent.id}`}>
              <MessageSquare aria-hidden="true" />
              Open in Chat
            </Link>
          </Button>
        )}
      </div>

      <nav aria-label="Agent settings" className="sticky top-(--navbar-height) z-20 border-b bg-background max-md:-mx-4 max-md:px-2">
        <div className="flex gap-1 overflow-x-auto">
          {[...SECTIONS, { id: "test", label: "Test" } as const].map(({ id, label }) => {
            const isTest = id === "test";
            const count = isTest ? 0 : counts[id];
            return (
              <button
                key={id}
                type="button"
                aria-current={(isTest ? testing : section === id && !testing) ? "page" : undefined}
                onClick={() => show(id)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-md:flex-1 max-md:px-1",
                  isTest ? "lg:hidden" : section === id && "lg:border-primary lg:text-foreground",
                  (isTest ? testing : section === id && !testing) && "border-primary text-foreground",
                )}
              >
                {label}
                {count > 0 && <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{count}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="grid items-start gap-6 max-md:grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <form onSubmit={onSubmit} noValidate className={cn("min-w-0 space-y-4 [&_:is(input,textarea)]:scroll-mt-36 max-md:[&_:is(input,textarea)]:scroll-mb-32", testing && "hidden lg:block")}>
          <Panel id="setup" open={section === "setup"}>
              <div className="grid gap-4 *:min-w-0 max-md:grid-cols-1 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="agent-name">Name</Label>
                  <VoiceInput
                    id="agent-name"
                    value={name}
                    onChange={(event) => edit(setName)(event.target.value)}
                    placeholder="Support assistant"
                    maxLength={80}
                    aria-required="true"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={errors.name ? "agent-name-error" : undefined}
                    className="h-11 text-base md:h-9 md:text-sm"
                  />
                  {errors.name && <p id="agent-name-error" className="text-sm text-destructive">{errors.name}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="agent-model-profile">Model</Label>
                  <Select value={profileId} onValueChange={edit(setProfileId)} disabled={!hasChoices && !agent}>
                    <SelectTrigger id="agent-model-profile" className="w-full min-w-0 *:data-[slot=select-value]:min-w-0 data-[size=default]:h-11 md:data-[size=default]:h-9" aria-invalid={errors.profile ? true : undefined}>
                      <SelectValue placeholder="Choose a model profile" />
                    </SelectTrigger>
                    <SelectContent className="max-md:max-w-[calc(100vw-2rem)] max-md:**:data-[slot=select-item]:min-h-11">
                      {agent && <SelectItem value={KEEP_CURRENT_MODEL}>Keep current: {agent.model}</SelectItem>}
                      {models.profiles.map((profile) => (
                        <SelectItem key={profile.id} value={profile.id}>
                          {profile.name} · {profile.modelName}
                          {profile.isDefault ? " (default)" : ""}
                        </SelectItem>
                      ))}
                      {models.sharedConfigured && <SelectItem value={SHARED_PROFILE_ID}>{SHARED_PROFILE_NAME}</SelectItem>}
                    </SelectContent>
                  </Select>
                  {errors.profile && <p className="text-sm text-destructive">{errors.profile}</p>}
                  {!hasChoices && !agent && (
                    <p className="text-sm text-muted-foreground">
                      No model profiles yet. <Link href="/settings/ai" className="underline underline-offset-4">Add one in AI Settings</Link> first.
                    </p>
                  )}
                  {profileChanged && profileId === KEEP_CURRENT_MODEL && (
                    <p className="text-xs text-amber-700 dark:text-amber-400">This agent&apos;s profile changed. Pick it again and save to use the new settings.</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Copied when you save, with its key. After editing a profile, pick it again. Chats go to that provider.
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agent-description">Short description (optional)</Label>
                <VoiceInput
                  id="agent-description"
                  value={description}
                  onChange={(event) => edit(setDescription)(event.target.value)}
                  placeholder="Answers product questions for new customers"
                  className="h-11 text-base md:h-9 md:text-sm"
                />
              </div>
              <hr />
              {!instructions.trim() && (
                <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:grid-cols-2">
                  <span className="text-xs text-muted-foreground max-md:col-span-2">Start from:</span>
                  {INSTRUCTION_TEMPLATES.map((template) => (
                    <Button key={template.label} type="button" variant="outline" size="sm" className="h-11 max-md:h-auto max-md:min-h-11 max-md:whitespace-normal md:h-7" onClick={() => edit(setInstructions)(template.text)}>
                      {template.label}
                    </Button>
                  ))}
                </div>
              )}
              <MarkdownEditor
                id="agent-instructions"
                label="Instructions"
                value={instructions}
                onChange={edit(setInstructions)}
                placeholder="You are a helpful assistant that..."
                error={errors.instructions}
                hint="Say its role, its goal, and what it must not do. Markdown is supported."
                className="min-h-64 max-md:max-h-[60dvh]"
                actions={
                  prompts.length > 0 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" variant="outline" size="sm" className="h-11 md:h-8">Insert saved prompt</Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="max-h-72 max-w-xs overflow-y-auto">
                        {prompts.map((prompt) => (
                          <DropdownMenuItem key={prompt.name} className="min-h-11 md:min-h-8" onSelect={() => insertPrompt(prompt.content)}>
                            <span className="truncate">{prompt.name}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )
                }
              />
              <PromptAssist
                kind="agent"
                idPrefix="agent"
                value={instructions}
                onChange={edit(setInstructions)}
                name={name}
                description={description}
              />
          </Panel>

          <Panel id="opening" open={section === "opening"}>
              <div className="space-y-1.5">
                <Label htmlFor="agent-starters">Example questions (optional)</Label>
                <VoiceTextarea
                  id="agent-starters"
                  value={starters}
                  onChange={(event) => edit(setStarters)(event.target.value)}
                  placeholder={"Where is my order?\nHelp me write a refund reply"}
                  className="min-h-20 text-base max-md:max-h-48 md:text-sm"
                />
                <p className="text-xs text-muted-foreground">One per line, up to four. People see them on an empty chat, and you can click them in the test.</p>
              </div>
              <StartFormField value={startForm} onChange={edit(setStartForm)} />
          </Panel>

          <Panel id="abilities" open={section === "abilities"}>
            <div className="divide-y">
              <SwitchRow label="Talk only (persona)" help="Conversation only. Saving clears tools, skills, helpers, memory, canvas, and cards." checked={persona} onChange={edit(setPersona)} />
              <SwitchRow
                label="Can join chat rooms"
                help="Pick it when starting a room with several agents. It gets no tools there."
                checked={chatRoomEligible || persona}
                disabled={persona}
                onChange={edit(setChatRoomEligible)}
              />
              {!persona &&
                [
                  { label: "Memory", help: "Keeps notes about each user. They can see, edit, and turn it off.", on: memory, set: setMemory },
                  { label: "Profile", help: "Reads and updates the user's shared profile, which can reach this agent's tools.", on: profile, set: setProfile },
                  { label: "Dashboard", help: "Posts topics to the user's shared dashboard and acts on them.", on: dashboard, set: setDashboard },
                  { label: "Canvas", help: "A document beside the chat that you both edit. Needs a model with tool calling.", on: canvas, set: setCanvas },
                  { label: "Diagrams", help: "Flowcharts and mind maps beside the chat. Needs a model with tool calling.", on: diagrams, set: setDiagrams },
                  { label: "Cards", help: "Shows answers as cards you define. Needs a model with tool calling.", on: cardsOn, set: setCardsOn },
                ].map((ability) => <SwitchRow key={ability.label} label={ability.label} help={ability.help} checked={ability.on} onChange={edit(ability.set)} />)}
            </div>
            {cardsOn && !persona && (
              <div className="space-y-2 border-t pt-4">
                <h2 className="text-sm font-semibold">Card shapes</h2>
                <CardsField value={cards} onChange={edit(setCards)} instructions={instructions} onInstructionsChange={edit(setInstructions)} />
              </div>
            )}
          </Panel>

          <Panel id="tools" open={section === "tools"}>
            {persona ? (
              <p className="text-sm text-muted-foreground">A talk-only agent has no tools. Turn that off under Abilities to add some.</p>
            ) : (
              <div className="divide-y *:py-5 *:first:pt-0 *:last:pb-0">
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold">MCP servers</h2>
                  <McpServersField agentId={agent?.id} initial={agent?.mcpServers ?? []} onEdit={() => setDirty(true)} onCount={setServerCount} />
                </div>
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold">Skills</h2>
                  <SkillsField rows={skills} onChange={edit(setSkills)} library={skillLibrary} />
                </div>
                <fieldset className="space-y-2">
                  <legend className="float-left mb-2 w-full text-sm font-semibold">Helpers (sub-agents)</legend>
                  {candidates.length === 0 ? (
                    <p className="clear-left text-sm text-muted-foreground">Create another agent to let this one hand work to it.</p>
                  ) : (
                    <div className="clear-left divide-y">
                      {candidates.map((candidate) => (
                        <SwitchRow
                          key={candidate.id}
                          label={candidate.name}
                          help={candidate.description}
                          checked={subAgentIds.includes(candidate.id)}
                          onChange={(on) => edit(setSubAgentIds)(on ? [...subAgentIds, candidate.id] : subAgentIds.filter((id) => id !== candidate.id))}
                        />
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">Each helper uses its own model, tools, and approvals.</p>
                </fieldset>
              </div>
            )}
          </Panel>

          <div className="sticky bottom-0 z-20 space-y-2 rounded-xl border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-sm max-md:-mx-4 max-md:rounded-none max-md:border-x-0 max-md:border-b-0 max-md:px-4">
            {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
            <div className="flex items-center justify-between gap-3">
              <span role="status" className="text-xs text-muted-foreground">
                {pending ? "Saving..." : dirty ? "Unsaved changes" : agent ? "All changes saved" : "Not saved yet"}
              </span>
              <Button type="submit" className="h-11 max-md:flex-1 md:h-9" disabled={pending || (Boolean(agent) && !dirty)}>
                {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
                {agent ? "Save changes" : "Create agent"}
              </Button>
            </div>
          </div>
        </form>

        <div
          ref={chatHeightRef}
          className={cn(
            "h-[55svh] min-h-80 max-md:h-[calc(var(--chat-height,70svh)-1rem-env(safe-area-inset-bottom))] lg:sticky lg:top-[calc(var(--navbar-height)+3.75rem)] lg:block lg:h-[calc(100svh-var(--navbar-height)-10rem)] lg:min-h-96",
            !testing && "hidden",
          )}
        >
          <TestPanel
            draft={{
              agentId: agent?.id,
              name,
              instructions,
              profileId,
              skills: skills.map(toSkill).filter((skill) => skill.name && skill.description && skill.instructions),
            }}
            starters={starterList(starters)}
            skipped={skipped}
          />
        </div>
      </div>
    </div>
  );
}
