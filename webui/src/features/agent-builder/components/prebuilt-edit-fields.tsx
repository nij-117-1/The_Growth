"use client";

/** The sections of a ready-made agent's settings: general details, memory, tools, cards, the chat form and chat abilities. */
import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { EditableAgent, EditableTool, MemoryChoice } from "../actions/prebuilt-actions";
import type { FollowUp } from "../prebuilt/types";
import { MemoryScope } from "./memory/memory-scope";
import { EDIT_LIMITS, type AgentEdits } from "../lib/agent-edits";
import { CARD_INFO, type CardToolName } from "../lib/cards";
import { CARD_ICONS } from "./chat/cards/card-icons";
import { CardsField } from "./editor/cards-field";
import { StartFormField } from "./editor/start-form-field";
import { MAX_CARD_TOOLS } from "../lib/custom-cards";
import { FORM_LIMITS, type FormField } from "../lib/start-form";

export interface EditState {
  name: string;
  description: string;
  /** One per line. */
  starters: string;
  canvas: boolean;
  keyConcepts: boolean;
  diagram: boolean;
  followUpsOn: boolean;
  followUps: FollowUp[];
  form: FormField[];
  /** Card schemas of the user's own, as JSON text. */
  custom: string[];
  /** Every tool that is on. */
  tools: string[];
}

export function editState({ defaults, edits, tools }: EditableAgent): EditState {
  return {
    name: edits.name ?? defaults.name,
    description: edits.description ?? defaults.description,
    starters: (edits.starters ?? defaults.starters).join("\n"),
    canvas: edits.canvas ?? defaults.canvas,
    keyConcepts: edits.keyConcepts ?? defaults.keyConcepts,
    diagram: edits.diagram ?? defaults.diagram,
    followUpsOn: !edits.followUpsOff && (edits.followUps ?? defaults.followUps).length > 0,
    followUps: edits.followUps ?? defaults.followUps,
    form: edits.form ?? defaults.form,
    custom: (edits.custom ?? []).map((card) => JSON.stringify(card, null, 2)),
    tools: tools.filter((tool) => (tool.own ? !edits.off?.includes(tool.name) : edits.added?.includes(tool.name))).map((tool) => tool.name),
  };
}

/** What to save. The server keeps only what differs from the app's agent. */
export function toEdits(state: EditState, { tools }: EditableAgent): AgentEdits {
  return {
    name: state.name,
    description: state.description,
    starters: state.starters.split("\n"),
    canvas: state.canvas,
    keyConcepts: state.keyConcepts,
    diagram: state.diagram,
    followUps: state.followUps,
    form: state.form,
    followUpsOff: !state.followUpsOn,
    off: tools.filter((tool) => tool.own && !state.tools.includes(tool.name)).map((tool) => tool.name),
    added: tools.filter((tool) => !tool.own && state.tools.includes(tool.name)).map((tool) => tool.name),
  };
}

const label = (name: string) => name.replace(/^show_/, "").replace(/_/g, " ");

export interface SectionProps {
  agent: EditableAgent;
  state: EditState;
  onChange: (state: EditState) => void;
}

const isCard = (agent: EditableAgent, name: string) => agent.tools.some((tool) => tool.name === name && tool.card);

/** The tools that are on, split the way the sections count them. */
export function counts({ agent, state }: Pick<SectionProps, "agent" | "state">) {
  const cards = state.tools.filter((name) => isCard(agent, name)).length;
  return { tools: state.tools.length - cards, cards: cards + state.custom.filter((text) => text.trim()).length };
}

/** Which sections differ from the app's agent. */
export function changedSections({ agent, state }: Pick<SectionProps, "agent" | "state">) {
  const base = editState({ ...agent, edits: {} });
  const differs = (keys: (keyof EditState)[]) => keys.some((key) => JSON.stringify(state[key]) !== JSON.stringify(base[key]));
  const picked = (list: EditState, cards: boolean) => list.tools.filter((name) => isCard(agent, name) === cards).sort().join();
  return {
    general: differs(["name", "description", "starters"]),
    tools: picked(state, false) !== picked(base, false),
    cards: differs(["custom"]) || picked(state, true) !== picked(base, true),
    form: differs(["form"]),
    chat: differs(["canvas", "diagram", "keyConcepts", "followUpsOn", "followUps"]),
  };
}

const withTool = (tools: string[], name: string, on: boolean) => (on ? [...tools, name] : tools.filter((item) => item !== name));

const ROW = "flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-accent/40";
const LIST = "divide-y overflow-hidden rounded-xl border";

function Badge({ children }: { children: string }) {
  return <span className="rounded-full border px-1.5 text-[10px] font-normal text-muted-foreground">{children}</span>;
}

/** One thing to switch on or off. */
function SwitchRow({ title, detail, on, onChange, badges }: { title: string; detail?: string; on: boolean; onChange: (on: boolean) => void; badges?: string[] }) {
  return (
    <label className={ROW}>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
          <span className="first-letter:uppercase">{title}</span>
          {badges?.map((badge) => <Badge key={badge}>{badge}</Badge>)}
        </span>
        {detail && <span className="line-clamp-2 block text-xs text-muted-foreground">{detail}</span>}
      </span>
      <Switch checked={on} onCheckedChange={onChange} />
    </label>
  );
}

export function GeneralSection({ state, onChange }: SectionProps) {
  const set = (change: Partial<EditState>) => onChange({ ...state, ...change });
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="agent-name">Name</Label>
        <Input id="agent-name" value={state.name} maxLength={EDIT_LIMITS.name} onChange={(event) => set({ name: event.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="agent-description">Description</Label>
        <Input id="agent-description" value={state.description} maxLength={EDIT_LIMITS.description} onChange={(event) => set({ description: event.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="agent-starters">Example prompts</Label>
        <Textarea id="agent-starters" rows={4} value={state.starters} onChange={(event) => set({ starters: event.target.value })} />
        <p className="text-xs text-muted-foreground">One per line. The first {EDIT_LIMITS.starters} are shown on a new chat.</p>
      </div>
    </>
  );
}

export function ToolsSection({ agent, state, onChange }: SectionProps) {
  const [query, setQuery] = useState("");
  const own = agent.tools.filter((tool) => tool.own && !tool.card);
  const others = agent.tools.filter((tool) => !tool.own && !tool.card);
  const words = query.trim().toLowerCase();
  const found = others.filter((tool) => `${label(tool.name)} ${tool.description}`.toLowerCase().includes(words));
  const row = (tool: EditableTool) => (
    <SwitchRow
      key={tool.name}
      title={label(tool.name)}
      detail={tool.description}
      badges={[tool.asksFirst ? "Asks first" : "", tool.web ? "Web" : ""].filter(Boolean)}
      on={state.tools.includes(tool.name)}
      onChange={(on) => onChange({ ...state, tools: withTool(state.tools, tool.name, on) })}
    />
  );
  const added = others.filter((tool) => state.tools.includes(tool.name));

  return (
    <>
      {own.length > 0 ? <div className={LIST}>{own.map(row)}</div> : <p className="text-sm text-muted-foreground">This agent has no app tools of its own.</p>}
      <div className="space-y-2">
        <h4 className="text-sm font-semibold">Borrow from other agents</h4>
        <p className="text-xs text-muted-foreground">One agent cannot have both web tools and tools for your own data.</p>
        {added.length > 0 && <div className={LIST}>{added.map(row)}</div>}
        <Input type="search" aria-label="Search tools to add" placeholder="Search tools to add, such as tasks or notes" value={query} onChange={(event) => setQuery(event.target.value)} />
        {words && (found.some((tool) => !state.tools.includes(tool.name))
          ? <div className={LIST}>{found.filter((tool) => !state.tools.includes(tool.name)).map(row)}</div>
          : <p className="text-sm text-muted-foreground">Nothing else matches.</p>)}
      </div>
    </>
  );
}

export function CardsSection({ agent, state, onChange, canWriteCards }: SectionProps & { canWriteCards: boolean }) {
  const set = (change: Partial<EditState>) => onChange({ ...state, ...change });
  const cards = agent.tools.filter((tool) => tool.card);

  /** Adds an editable copy and switches the built-in one off, so the agent does not have both. */
  function copyCard(tool: EditableTool) {
    if (!tool.definition) return;
    const { name } = JSON.parse(tool.definition) as { name: string };
    if (state.custom.some((text) => text.includes(`"name": "${name}"`))) return;
    set({ custom: [...state.custom, tool.definition], tools: withTool(state.tools, tool.name, false) });
  }

  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        {cards.map((tool) => {
          const name = tool.name as CardToolName;
          const Icon = CARD_ICONS[name];
          const on = state.tools.includes(name);
          return (
            <div key={name} className={cn("rounded-xl border p-3", on && "border-primary/50 bg-primary/5")}>
              <label className="flex cursor-pointer items-start gap-2.5">
                <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{CARD_INFO[name].label}</span>
                  <span className="block text-xs text-muted-foreground">{CARD_INFO[name].shows}</span>
                </span>
                <Switch checked={on} onCheckedChange={(next) => set({ tools: withTool(state.tools, name, next) })} />
              </label>
              <details className="mt-1 text-xs">
                <summary className="min-h-11 cursor-pointer py-2 text-muted-foreground md:min-h-6 md:py-1">Schema of {tool.name}</summary>
                <pre className="max-h-40 overflow-auto rounded-md bg-muted p-2 text-[11px]">{tool.definition}</pre>
                <Button type="button" variant="link" className="h-11 px-0 text-xs md:h-7" disabled={state.custom.length >= MAX_CARD_TOOLS} onClick={() => copyCard(tool)}>
                  Make my own from this
                </Button>
              </details>
            </div>
          );
        })}
      </div>
      <div className="space-y-2">
        <h4 className="text-sm font-semibold">My own cards</h4>
        <CardsField value={state.custom} onChange={(custom) => set({ custom })} canGenerate={canWriteCards} />
      </div>
    </>
  );
}

export function MemorySection({ value, onChange }: { value: MemoryChoice; onChange: (value: MemoryChoice) => void }) {
  const set = (change: Partial<MemoryChoice>) => onChange({ ...value, ...change });
  return (
    <>
      <div className={LIST}>
        <SwitchRow title="Memory" detail="The agent keeps its own notes about you." on={value.memory} onChange={(memory) => set({ memory })} />
      </div>
      {value.memory && <MemoryScope name="prebuilt-memory-scope" everywhere={value.everywhere} onChange={(everywhere) => set({ everywhere })} />}
      <div className={LIST}>
        <SwitchRow title="My profile" detail="It reads your shared profile and the skill's subject notes." on={value.profile} onChange={(profile) => set({ profile })} />
        <SwitchRow title="Noticeboard" detail="It reads and adds items on your noticeboard." on={value.dashboard} onChange={(dashboard) => set({ dashboard })} />
      </div>
    </>
  );
}

function FollowUpsField({ state, onChange }: Pick<SectionProps, "state" | "onChange">) {
  const blank = { label: "", message: "" };
  const rows = state.followUps;
  const setRows = (followUps: FollowUp[]) => onChange({ ...state, followUps });
  const edit = (index: number, change: Partial<FollowUp>) => setRows(rows.map((row, at) => (at === index ? { ...row, ...change } : row)));
  return (
    <div className="space-y-2">
      <div className={LIST}>
        <SwitchRow
          title="Follow-up buttons"
          detail="One-tap requests under the latest reply."
          on={state.followUpsOn}
          onChange={(followUpsOn) => onChange({ ...state, followUpsOn, followUps: followUpsOn && !rows.length ? [blank] : rows })}
        />
      </div>
      {state.followUpsOn && (
        <>
          {rows.map((row, index) => (
            // Rows have no id, and the inputs are controlled, so the position is a safe key.
            <div key={index} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <Input aria-label={`Button ${index + 1} label`} placeholder="Button label" className="sm:w-40" maxLength={EDIT_LIMITS.followUpLabel} value={row.label} onChange={(event) => edit(index, { label: event.target.value })} />
              <Input aria-label={`Button ${index + 1} message`} placeholder="What it sends" className="min-w-0 flex-1" maxLength={EDIT_LIMITS.starter} value={row.message} onChange={(event) => edit(index, { message: event.target.value })} />
              <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label={`Remove button ${index + 1}`} onClick={() => setRows(rows.filter((_, at) => at !== index))}>
                <X aria-hidden="true" />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" className="h-11 md:h-8" disabled={rows.length >= EDIT_LIMITS.followUps} onClick={() => setRows([...rows, blank])}>
            Add a button
          </Button>
        </>
      )}
    </div>
  );
}

export function ChatFormSection({ state, onChange }: SectionProps) {
  return (
    <>
      <StartFormField hideHeading maxFields={FORM_LIMITS.readyMadeFields} value={state.form} onChange={(form) => onChange({ ...state, form })} />
      <p className="text-xs text-muted-foreground">
        A field marked “Keep for the whole chat” goes with every message and can be changed under Chat settings. The rest make up the first message. The agent&apos;s instructions may mention a field by its name.
      </p>
    </>
  );
}

export function ChatSection({ state, onChange }: SectionProps) {
  const set = (change: Partial<EditState>) => onChange({ ...state, ...change });
  return (
    <>
    <div className={LIST}>
      <SwitchRow title="Canvas" detail="A document beside the chat that you both edit. On in new chats; each chat can switch it." on={state.canvas} onChange={(canvas) => set({ canvas })} />
      <SwitchRow title="Diagrams" detail="Flowcharts and mind maps in their own panel. On in new chats; each chat can switch it." on={state.diagram} onChange={(diagram) => set({ diagram })} />
      <SwitchRow title="Key concepts" detail="Listed under each reply, with one more model call." on={state.keyConcepts} onChange={(keyConcepts) => set({ keyConcepts })} />
    </div>
    <FollowUpsField state={state} onChange={onChange} />
    </>
  );
}
