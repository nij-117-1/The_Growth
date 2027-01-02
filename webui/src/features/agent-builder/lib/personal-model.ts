// src/features/agent-builder/lib/personal-model.ts
/**
 * Personal agents: a user's own instructions and model settings, seen only by
 * them. Their tools show things beside the chat (canvas, diagrams, cards) and,
 * when switched on, read the owner's memory, profile and noticeboard. These replaced the old chat personas. Pure.
 */
import type { FollowUp } from "../prebuilt/types";
import { cleanFollowUps } from "./agent-edits";
import { cleanCardTools, type CardToolName } from "./cards";
import { MAX_CARD_TOOLS, parseCardDefinition, parseCardDefinitions, type CardDefinition } from "./custom-cards";
import { cleanStartForm, startFormProblem, type FormField } from "./start-form";

export interface PersonalAgent {
  /** Starts with "my-", which no saved or prebuilt agent does. */
  id: string;
  name: string;
  description: string;
  avatar: string;
  systemPrompt: string;
  /** Optional model name override. Empty uses the chat model from Settings > AI. */
  model: string;
  temperature: number;
  topP: number;
  /** 0 leaves it to the provider. */
  maxTokens: number;
  starters: string[];
  /** Asked before a new chat starts. */
  startForm?: FormField[];
  /** Reads each finished reply aloud. */
  autoSpeak: boolean;
  /** New chats start with a canvas. Each chat can switch it. */
  canvas?: boolean;
  /** New chats start with diagrams on. */
  diagram?: boolean;
  /** The agent keeps notes about its owner. */
  memory?: boolean;
  /** Reads and updates the owner's shared profile. */
  profile?: boolean;
  /** Reads and adds noticeboard items. */
  dashboard?: boolean;
  /** Built-in cards switched on, each its own tool. */
  builtInCards?: CardToolName[];
  /** The owner's own card shapes. */
  cards?: CardDefinition[];
  /** One-tap requests under the latest reply. */
  followUps?: FollowUp[];
  /** Lists the key concepts under each reply, with one more model call per reply. */
  keyConcepts?: boolean;
  /** Can be picked for a chat room. */
  chatRoomEligible?: boolean;
  /** Talk only. Personal agents never have tools, so this only marks intent. */
  persona?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PersonalDraft = Omit<PersonalAgent, "id" | "createdAt" | "updatedAt">;

export const PERSONAL_PREFIX = "my-";
export const MAX_PERSONAL_AGENTS = 100;

export const PERSONAL_LIMITS = {
  nameChars: 60,
  descriptionChars: 200,
  systemPromptChars: 8000,
  avatarChars: 4,
  starterCount: 4,
  starterChars: 120,
  maxTokens: 32000,
  ideaChars: 500,
} as const;

export const DEFAULT_AVATAR = "🤖";

export const EMPTY_PERSONAL_DRAFT: PersonalDraft = {
  name: "",
  description: "",
  avatar: DEFAULT_AVATAR,
  systemPrompt: "",
  model: "",
  temperature: 0.7,
  topP: 1,
  maxTokens: 0,
  starters: [],
  startForm: [],
  autoSpeak: false,
  canvas: false,
  diagram: false,
  memory: false,
  profile: false,
  dashboard: false,
  builtInCards: [],
  cards: [],
  followUps: [],
  keyConcepts: false,
  chatRoomEligible: false,
  persona: false,
};

export function draftFromPersonal(persona: PersonalAgent): PersonalDraft {
  return {
    name: persona.name,
    description: persona.description,
    avatar: persona.avatar,
    systemPrompt: persona.systemPrompt,
    model: persona.model,
    temperature: persona.temperature,
    topP: persona.topP,
    maxTokens: persona.maxTokens,
    starters: persona.starters,
    startForm: persona.startForm ?? [],
    autoSpeak: persona.autoSpeak,
    canvas: persona.canvas === true,
    diagram: persona.diagram === true,
    memory: persona.memory === true,
    profile: persona.profile === true,
    dashboard: persona.dashboard === true,
    builtInCards: persona.builtInCards ?? [],
    cards: persona.cards ?? [],
    followUps: persona.followUps ?? [],
    keyConcepts: persona.keyConcepts === true,
    chatRoomEligible: persona.chatRoomEligible === true || persona.persona === true,
    persona: persona.persona === true,
  };
}

export type PersonalFieldErrors = Partial<Record<keyof PersonalDraft, string>>;

/** One message per invalid field, in the order the editor shows them. */
export function personalFieldErrors(draft: PersonalDraft): PersonalFieldErrors {
  const errors: PersonalFieldErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = "Give the agent a name.";
  else if (name.length > PERSONAL_LIMITS.nameChars) errors.name = `Keep the name under ${PERSONAL_LIMITS.nameChars} characters.`;
  if (draft.description.trim().length > PERSONAL_LIMITS.descriptionChars) {
    errors.description = `Keep the description under ${PERSONAL_LIMITS.descriptionChars} characters.`;
  }
  if (draft.systemPrompt.length > PERSONAL_LIMITS.systemPromptChars) {
    errors.systemPrompt = `Keep the system prompt under ${PERSONAL_LIMITS.systemPromptChars} characters.`;
  }
  if (!(draft.temperature >= 0 && draft.temperature <= 2)) errors.temperature = "Temperature must be between 0 and 2.";
  if (!(draft.topP > 0 && draft.topP <= 1)) errors.topP = "Top P must be above 0 and at most 1.";
  if (!Number.isInteger(draft.maxTokens) || draft.maxTokens < 0 || draft.maxTokens > PERSONAL_LIMITS.maxTokens) {
    errors.maxTokens = `Max tokens must be 0 (provider default) or a whole number up to ${PERSONAL_LIMITS.maxTokens}.`;
  }
  const formProblem = startFormProblem(draft.startForm);
  if (formProblem) errors.startForm = formProblem;
  return errors;
}

export function validatePersonalDraft(draft: PersonalDraft): string | null {
  return Object.values(personalFieldErrors(draft))[0] ?? null;
}

export function cleanStarters(lines: readonly string[]): string[] {
  return lines
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, PERSONAL_LIMITS.starterCount)
    .map((line) => line.slice(0, PERSONAL_LIMITS.starterChars));
}

export function parseStarterText(text: string): string[] {
  return cleanStarters(text.split("\n"));
}

/** The entries that are real card definitions, up to the limit. */
function validCards(value: unknown): CardDefinition[] {
  if (!Array.isArray(value)) return [];
  const texts = value.map((card) => JSON.stringify(card) ?? "").filter((text) => typeof parseCardDefinition(text) !== "string");
  const cards = parseCardDefinitions(texts.slice(0, MAX_CARD_TOOLS));
  return typeof cards === "string" ? [] : cards;
}

function cleanDraft(draft: PersonalDraft): PersonalDraft {
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    avatar: Array.from(draft.avatar.trim()).slice(0, PERSONAL_LIMITS.avatarChars).join("") || DEFAULT_AVATAR,
    systemPrompt: draft.systemPrompt.trim(),
    model: draft.model.trim(),
    temperature: Math.round(draft.temperature * 100) / 100,
    topP: Math.round(draft.topP * 100) / 100,
    maxTokens: Math.round(draft.maxTokens),
    starters: cleanStarters(draft.starters),
    startForm: cleanStartForm(draft.startForm),
    autoSpeak: draft.autoSpeak === true,
    canvas: draft.canvas === true,
    // A persona only talks, so it keeps no diagrams or cards.
    diagram: draft.persona !== true && draft.diagram === true,
    memory: draft.persona !== true && draft.memory === true,
    profile: draft.persona !== true && draft.profile === true,
    dashboard: draft.persona !== true && draft.dashboard === true,
    builtInCards: draft.persona ? [] : cleanCardTools(draft.builtInCards),
    cards: draft.persona ? [] : validCards(draft.cards),
    followUps: cleanFollowUps(draft.followUps),
    keyConcepts: draft.keyConcepts === true,
    persona: draft.persona === true,
    chatRoomEligible: draft.persona === true || draft.chatRoomEligible === true,
  };
}

export function createPersonal(draft: PersonalDraft, id: string, now: string): PersonalAgent {
  return { id, ...cleanDraft(draft), createdAt: now, updatedAt: now };
}

export function updatePersonal(persona: PersonalAgent, draft: PersonalDraft, now: string): PersonalAgent {
  return { ...persona, ...cleanDraft(draft), updatedAt: now };
}

export function duplicatePersonal(persona: PersonalAgent, id: string, now: string): PersonalAgent {
  return {
    ...persona,
    id,
    name: `${persona.name} (copy)`.slice(0, PERSONAL_LIMITS.nameChars),
    createdAt: now,
    updatedAt: now,
  };
}

/** The instructions of the "General Assistant" persona every user was given. The built-in Assistant replaces it. */
export const OLD_SEED_PROMPT = "You are a helpful assistant. Answer clearly and concisely, and say when you are not sure.";

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function number(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function normalizePersonalAgents(value: unknown): PersonalAgent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): PersonalAgent[] => {
    if (!item || typeof item !== "object") return [];
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== "string" || typeof raw.name !== "string") return [];
    const epoch = new Date(0).toISOString();
    const starters = Array.isArray(raw.starters)
      ? cleanStarters(raw.starters.filter((entry): entry is string => typeof entry === "string"))
      : [];
    return [
      {
        id: raw.id,
        name: raw.name,
        description: text(raw.description),
        avatar: text(raw.avatar) || DEFAULT_AVATAR,
        systemPrompt: text(raw.systemPrompt),
        model: text(raw.model),
        temperature: number(raw.temperature, 0.7),
        topP: number(raw.topP, 1),
        maxTokens: number(raw.maxTokens, 0),
        starters,
        startForm: cleanStartForm(raw.startForm),
        autoSpeak: raw.autoSpeak === true,
        canvas: raw.canvas === true,
        diagram: raw.diagram === true,
        memory: raw.memory === true,
        profile: raw.profile === true,
        dashboard: raw.dashboard === true,
        builtInCards: cleanCardTools(raw.builtInCards),
        cards: validCards(raw.cards),
        followUps: cleanFollowUps(raw.followUps),
        keyConcepts: raw.keyConcepts === true,
        chatRoomEligible: raw.chatRoomEligible === true || raw.persona === true,
        persona: raw.persona === true,
        createdAt: text(raw.createdAt) || epoch,
        updatedAt: text(raw.updatedAt) || epoch,
      },
    ];
  });
}

/** Turns a model-written persona into the fields the editor fills in. Pure. */
export function normalizeGeneratedAgent(raw: unknown): Pick<PersonalDraft, "name" | "description" | "avatar" | "systemPrompt" | "starters"> {
  const record: Record<string, unknown> = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const field = (key: string): string => (typeof record[key] === "string" ? (record[key] as string).trim() : "");

  const name = field("name").slice(0, PERSONAL_LIMITS.nameChars);
  const systemPrompt = field("systemPrompt").slice(0, PERSONAL_LIMITS.systemPromptChars).trim();
  if (!name || !systemPrompt) throw new Error("The assistant did not write an agent. Please try again.");

  const starterLines = field("starters")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ""));

  return {
    name,
    description: field("description").slice(0, PERSONAL_LIMITS.descriptionChars),
    avatar: Array.from(field("avatar")).slice(0, PERSONAL_LIMITS.avatarChars).join("") || DEFAULT_AVATAR,
    systemPrompt,
    starters: parseStarterText(starterLines.join("\n")),
  };
}
