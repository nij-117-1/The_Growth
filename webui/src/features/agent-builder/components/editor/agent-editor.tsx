/**
 * The page where an agent is built: the form on the left and a live test beside it (tabs on
 * small screens; on phones the tabs stick under the navbar and the test fills the screen). Saves through saveAgentAction. API keys and tool tokens never reach the
 * browser, so blank secrets keep the saved ones.
 */
"use client";

import type { FormField } from "../../lib/start-form";
import { StartFormField } from "./start-form-field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { ArrowLeft, Loader2, MessageSquare, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormSection } from "@/components/ui/form-layout";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

function Panel({ children }: { children: ReactNode }) {
  return <div className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">{children}</div>;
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
  const [tab, setTab] = useState<"build" | "test">("build");
  const hasTools = (agent?.mcpServers.length ?? 0) > 0;
  const hasAbilities = hasTools || skills.length > 0 || subAgentIds.length > 0;
  const hasChoices = models.profiles.length > 0 || models.sharedConfigured;
  useUnsavedGuard(dirty && !pending);
  const buildScroll = useRef(0);

  /** On phones each tab is its own screen: Test opens at the top, Configure where it was left. */
  function showTab(next: "build" | "test") {
    if (next === tab) return;
    const phone = window.matchMedia("(max-width: 767.98px)").matches;
    if (phone && tab === "build") buildScroll.current = window.scrollY;
    setTab(next);
    if (phone) requestAnimationFrame(() => window.scrollTo(0, next === "test" ? 0 : buildScroll.current));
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
      setTab("build");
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

  return (
    <div className="space-y-4">
      <div className={cn("flex flex-wrap items-center justify-between gap-2 max-md:flex-nowrap", tab === "test" && "max-md:hidden")}>
        <div className="min-w-0">
          {/* Phones have the breadcrumb for this. */}
          <Link href="/agent-builder/setup" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground max-md:hidden md:min-h-6">
            <ArrowLeft className="size-4" aria-hidden="true" />
            My agents
          </Link>
          <h1 className="truncate text-xl font-semibold md:text-2xl tracking-tight">{agent ? agent.name : "New agent"}</h1>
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

      <div className="max-md:sticky max-md:top-(--navbar-height) max-md:z-20 max-md:-mx-4 max-md:bg-background max-md:px-4 max-md:py-2 lg:hidden">
        <div className="grid grid-cols-2 gap-1 rounded-lg border p-1" role="group" aria-label="View">
          {(["build", "test"] as const).map((value) => (
            <Button key={value} type="button" variant={tab === value ? "secondary" : "ghost"} className="h-11 md:h-9" aria-pressed={tab === value} onClick={() => showTab(value)}>
              {value === "build" ? "Configure" : "Test"}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 max-md:grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <form onSubmit={onSubmit} noValidate className={cn("min-w-0 space-y-4 max-md:[&_:is(input,textarea)]:scroll-mt-36 max-md:[&_:is(input,textarea)]:scroll-mb-32", tab === "test" && "hidden lg:block")}>
          <Panel>
            <FormSection title="1. What is it?">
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
                  <details className="text-xs text-muted-foreground">
                    <summary className="min-h-11 cursor-pointer content-center md:min-h-0">How model profiles work</summary>
                    <p>
                      The agent copies the profile&apos;s model, address, and key when you save. Later profile edits do not change it until you pick the profile again and save. Messages, instructions, and tool results go to that provider.
                    </p>
                  </details>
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
            </FormSection>
          </Panel>

          <Panel>
            <FormSection title="2. What should it do?">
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
            </FormSection>
          </Panel>

          <Panel>
            <FormSection title="3. Extra abilities (optional)" description="Memory, tools, skills, and helpers. A simple agent needs none." collapsible defaultOpen={hasAbilities || memory || profile || dashboard || canvas || cardsOn || persona || chatRoomEligible}>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Chat rooms</legend>
                <label className="flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm">
                  <input type="checkbox" checked={chatRoomEligible || persona} disabled={persona} onChange={(event) => edit(setChatRoomEligible)(event.target.checked)} className="mt-1 size-5 shrink-0 accent-primary sm:size-4" />
                  <span className="min-w-0">
                    <span className="block font-medium">Can join chat rooms</span>
                    <span className="block text-muted-foreground">Lets you pick this agent when you start a room with several agents. It talks only in rooms and gets no tools there.</span>
                  </span>
                </label>
                <label className="flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm">
                  <input type="checkbox" checked={persona} onChange={(event) => edit(setPersona)(event.target.checked)} className="mt-1 size-5 shrink-0 accent-primary sm:size-4" />
                  <span className="min-w-0">
                    <span className="block font-medium">Persona (talk only)</span>
                    <span className="block text-muted-foreground">An agent for conversation only, in chat and in rooms. It has no tools, memory, skills, canvas, cards, or helpers, and turning this on clears them when you save.</span>
                  </span>
                </label>
              </fieldset>

              {!persona && [
                { label: "Allow memory", help: "Keeps notes about each user in this agent's own files. Users can see, edit, and turn it off.", on: memory, set: setMemory },
                { label: "Allow profile", help: "Reads and updates the user's shared profile. It can reach this agent's tools.", on: profile, set: setProfile },
                { label: "Allow dashboard", help: "Posts topics to the user's shared dashboard and acts on them.", on: dashboard, set: setDashboard },
                { label: "Canvas", help: "Start new chats with a canvas: a document beside the chat that the agent and the user both edit. Each chat can turn it off. The model must support tool calling.", on: canvas, set: setCanvas },
                { label: "Cards", help: "Let the agent show its answers as cards beside the chat, in the shapes you define below. The model must support tool calling.", on: cardsOn, set: setCardsOn },
              ].map((ability) => (
                <label key={ability.label} className="flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm">
                  <input type="checkbox" checked={ability.on} onChange={(event) => edit(ability.set)(event.target.checked)} className="mt-1 size-5 shrink-0 accent-primary sm:size-4" />
                  <span className="min-w-0">
                    <span className="block font-medium">{ability.label}</span>
                    <span className="block text-muted-foreground">{ability.help}</span>
                  </span>
                </label>
              ))}

              {cardsOn && !persona && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">Cards</h3>
                  <CardsField value={cards} onChange={edit(setCards)} instructions={instructions} onInstructionsChange={edit(setInstructions)} />
                </div>
              )}

              {!persona && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">Tools (MCP servers)</h3>
                  <McpServersField agentId={agent?.id} initial={agent?.mcpServers ?? []} onEdit={() => setDirty(true)} />
                </div>
              )}

              {!persona && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">Skills</h3>
                  <SkillsField rows={skills} onChange={edit(setSkills)} library={skillLibrary} />
                </div>
              )}

              {!persona && <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Helpers (sub-agents)</legend>
                {candidates.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Create another agent to let this one hand work to it.</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {candidates.map((candidate) => (
                      <label key={candidate.id} className="flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm">
                        <input
                          type="checkbox"
                          checked={subAgentIds.includes(candidate.id)}
                          onChange={(event) =>
                            edit(setSubAgentIds)(event.target.checked ? [...subAgentIds, candidate.id] : subAgentIds.filter((id) => id !== candidate.id))
                          }
                          className="mt-1 size-5 shrink-0 accent-primary sm:size-4"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium">{candidate.name}</span>
                          {candidate.description && <span className="block truncate text-muted-foreground">{candidate.description}</span>}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">Each helper uses its own model, tools, and approvals.</p>
              </fieldset>}
            </FormSection>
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
            "h-[55svh] min-h-80 max-md:h-[calc(var(--chat-height,70svh)-1rem-env(safe-area-inset-bottom))] lg:sticky lg:top-[calc(var(--navbar-height)+1rem)] lg:block lg:h-[calc(100svh-var(--navbar-height)-10rem)] lg:min-h-96",
            tab === "build" && "hidden",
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
