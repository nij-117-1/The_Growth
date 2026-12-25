/**
 * Custom cards: display tools an agent's owner defines with a JSON Schema. The model
 * calls one, and the call's arguments are the card. Running it changes nothing.
 * Pure and client-safe.
 */

export const MAX_CARD_TOOLS = 8;
export const MAX_CARD_DEFINITION_CHARS = 8_000;
/** Tool name prefix, so a card never collides with another tool and the chat can tell them apart. */
export const CUSTOM_CARD_PREFIX = "card__";

export interface CardDefinition {
  name: string;
  description: string;
  /** JSON Schema of the card's data. The top level is an object. */
  parameters: Record<string, unknown>;
}

export const EXAMPLE_CARD = JSON.stringify(
  {
    name: "candidate_summary",
    description: "Show a summary card for a job candidate. Use it whenever you assess a candidate.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Candidate name" },
        score: { type: "number", description: "Fit from 0 to 10" },
        strengths: { type: "array", items: { type: "string" } },
        next_step: { type: "string" },
      },
      required: ["title", "score"],
    },
  },
  null,
  2,
);

const NAME = /^[a-z][a-z0-9_]{0,39}$/;
const TYPES = ["object", "array", "string", "number", "integer", "boolean", "null"];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The first problem a model provider would reject, or null. */
function schemaProblem(schema: unknown, at: string, depth: number): string | null {
  if (!isObject(schema)) return `${at} must be an object.`;
  if (depth > 6) return `${at} is nested too deeply.`;
  if ("$ref" in schema) return `${at} uses $ref, which is not supported. Write the shape out.`;
  const types = schema.type === undefined ? [] : [schema.type].flat();
  if (types.some((type) => !TYPES.includes(type as string))) return `${at}.type must be one of ${TYPES.join(", ")}.`;
  if (types.includes("array") && !isObject(schema.items)) return `${at} is an array, so it needs "items".`;
  if (schema.items !== undefined) {
    const problem = schemaProblem(schema.items, `${at}.items`, depth + 1);
    if (problem) return problem;
  }
  if (schema.properties !== undefined) {
    if (!isObject(schema.properties)) return `${at}.properties must be an object.`;
    for (const [key, value] of Object.entries(schema.properties)) {
      const problem = schemaProblem(value, `${at}.${key}`, depth + 1);
      if (problem) return problem;
    }
  }
  if (schema.required !== undefined && !Array.isArray(schema.required)) return `${at}.required must be a list.`;
  return null;
}

/** A tool name made from any label, such as a file name or a schema title. */
function toName(label: string): string {
  const name = label.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^[^a-z]+/, "").slice(0, 40).replace(/_+$/, "");
  return name || "card";
}

/**
 * Brings the common shapes to { name, description, parameters }: the OpenAI wrapper,
 * `input_schema`, and a bare JSON Schema. A schema that is a list at the top becomes
 * an object with an `items` list, since tool arguments must be an object.
 */
function normalize(value: unknown, fallbackName?: string): unknown {
  if (isObject(value) && isObject(value.function)) value = value.function;
  if (!isObject(value)) return value;
  let { name, description } = value;
  let parameters = value.parameters ?? value.input_schema ?? value.inputSchema;
  if (parameters === undefined && (value.type === "object" || value.type === "array")) {
    parameters = value;
    name = toName(typeof value.title === "string" ? value.title : (fallbackName ?? "card"));
    description = typeof value.description === "string" && value.description.trim()
      ? value.description
      : `Show the ${humanize(name as string).toLowerCase()} card when it fits the user's request.`;
  }
  if (isObject(parameters) && parameters.type === "array") {
    parameters = { type: "object", properties: { items: parameters }, required: ["items"] };
  }
  return { name, description, parameters };
}

/**
 * Splits pasted or attached JSON into one definition text per card. Takes one
 * definition or schema, a list of them, or { "tools": [...] }. Each result still
 * has to pass `parseCardDefinition`.
 */
export function splitCardSource(text: string, fallbackName?: string): string[] | string {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return `This is not valid JSON: ${(error as Error).message}`;
  }
  const list = Array.isArray(value) ? value : isObject(value) && Array.isArray(value.tools) ? value.tools : [value];
  if (!list.length || !list.every(isObject)) return "Give a tool definition, a JSON Schema, or a list of them.";
  return list.map((item, index) =>
    JSON.stringify(normalize(item, list.length > 1 ? `${fallbackName ?? "card"}_${index + 1}` : fallbackName), null, 2),
  );
}

function describeFields(schema: Record<string, unknown>, indent: string, depth: number): string[] {
  if (!isObject(schema.properties) || depth > 2) return [];
  const required = Array.isArray(schema.required) ? schema.required : [];
  return Object.entries(schema.properties).flatMap(([key, raw]) => {
    const field = isObject(raw) ? raw : {};
    const items = isObject(field.items) ? field.items : undefined;
    const type = items ? `list of ${String(items.type ?? "value")}` : String(field.type ?? "value");
    const note = typeof field.description === "string" ? `: ${field.description.replace(/\s+/g, " ")}` : "";
    const choices = Array.isArray(field.enum) ? ` One of: ${field.enum.join(", ")}.` : "";
    const line = `${indent}- ${key} (${type}${required.includes(key) ? ", required" : ""})${note}${choices}`;
    return [line, ...describeFields(items ?? field, `${indent}  `, depth + 1)];
  });
}

export const CARD_GUIDE_HEADING = "## Card guide";

/** The system prompt section that matches the definitions. */
export function cardsGuide(cards: readonly CardDefinition[]): string {
  if (!cards.length) return "";
  const each = cards.map((card) => {
    const properties = isObject(card.parameters.properties) ? Object.values(card.parameters.properties) : [];
    const hasList = properties.some((field) => isObject(field) && field.type === "array");
    return [
      `### ${CUSTOM_CARD_PREFIX}${card.name}`,
      card.description,
      ...describeFields(card.parameters, "", 0),
      hasList ? "Put all entries of a list in one call." : "For several items, call it once for each.",
    ].join("\n");
  });
  return [CARD_GUIDE_HEADING, "Show these as cards by calling the tool. Fill fields only with facts you have, and do not repeat the card in your reply.", ...each].join("\n\n");
}

/** The instructions with their card guide added, replaced, or (with no cards) removed. Other text is kept. */
export function withCardGuide(instructions: string, cards: readonly CardDefinition[]): string {
  const lines = instructions.split("\n");
  const start = lines.findIndex((line) => line.trim() === CARD_GUIDE_HEADING);
  let before = instructions;
  let after = "";
  if (start !== -1) {
    const next = lines.findIndex((line, index) => index > start && /^#{1,2}\s/.test(line));
    before = lines.slice(0, start).join("\n");
    after = next === -1 ? "" : lines.slice(next).join("\n");
  }
  return [before.trim(), cardsGuide(cards), after.trim()].filter(Boolean).join("\n\n");
}

/** One pasted definition. Returns the card, or a message saying what to fix. */
export function parseCardDefinition(text: string): CardDefinition | string {
  if (text.length > MAX_CARD_DEFINITION_CHARS) return `Keep the definition under ${MAX_CARD_DEFINITION_CHARS} characters.`;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return `This is not valid JSON: ${(error as Error).message}`;
  }
  value = normalize(value);
  if (!isObject(value)) return "The definition must be a JSON object.";
  const { name, description, parameters } = value;
  if (typeof name !== "string" || !NAME.test(name)) return '"name" must be lower case letters, digits and _, up to 40.';
  if (typeof description !== "string" || !description.trim()) return '"description" must say when to show the card.';
  if (description.length > 1000) return '"description" must be 1000 characters or fewer.';
  if (!isObject(parameters) || parameters.type !== "object") return '"parameters" must be a JSON Schema with "type": "object".';
  if (!isObject(parameters.properties) || !Object.keys(parameters.properties).length) return '"parameters" needs at least one property.';
  return schemaProblem(parameters, "parameters", 0) ?? { name, description: description.trim(), parameters };
}

export function parseCardDefinitions(texts: readonly string[]): CardDefinition[] | string {
  if (texts.length > MAX_CARD_TOOLS) return `An agent can have up to ${MAX_CARD_TOOLS} cards.`;
  const cards: CardDefinition[] = [];
  for (const [index, text] of texts.entries()) {
    const card = parseCardDefinition(text);
    if (typeof card === "string") return `Card ${index + 1}: ${card}`;
    if (cards.some((other) => other.name === card.name)) return `Card name "${card.name}" is used more than once.`;
    cards.push(card);
  }
  return cards;
}

export function humanize(key: string): string {
  const text = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface CustomCard {
  /** The tool call id. */
  id: string;
  /** The card type, readable. */
  kind: string;
  title: string;
  /** The arguments without the one used as the title. */
  data: Record<string, unknown>;
}

interface MessagePart {
  type: string;
  toolName?: string;
  toolCallId?: string;
  state?: string;
  input?: unknown;
  output?: unknown;
}

/** The card of one reply part, or null. A call whose input failed the schema is not a card. */
export function readCustomCard(part: MessagePart): CustomCard | null {
  const name = part.type === "dynamic-tool" ? part.toolName : part.type.startsWith("tool-") ? part.type.slice(5) : undefined;
  if (!name?.startsWith(CUSTOM_CARD_PREFIX) || part.state !== "output-available") return null;
  if (!isObject(part.input) || !isObject(part.output) || part.output.shown !== true) return null;
  const kind = humanize(name.slice(CUSTOM_CARD_PREFIX.length));
  const titleKey = ["title", "name", "heading"].find((key) => typeof part.input === "object" && typeof (part.input as Record<string, unknown>)[key] === "string");
  const { [titleKey ?? ""]: title, ...data } = part.input;
  return { id: part.toolCallId ?? name, kind, title: (title as string | undefined) || kind, data };
}
