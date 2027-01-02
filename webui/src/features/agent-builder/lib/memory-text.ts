// src/features/agent-builder/lib/memory-text.ts
/**
 * Pure rules for the Markdown memory files: which paths exist, exact-text edits,
 * section search, the dashboard file format, and which abilities an agent has for
 * a user. No I/O. Tested by memory-text.test.ts.
 */
import { rankPages } from "@/features/reader/lib/ask";

export const PROFILE_FILE = "profile.md";
export const DASHBOARD_FILE = "dashboard.md";
export const INDEX_FILE = "MEMORY.md";
export const NOTES_FILE = "notes.md";
/** The files every allowed agent shares. */
export const SHARED_FILES = [PROFILE_FILE, DASHBOARD_FILE, NOTES_FILE] as const;
export type SharedFile = (typeof SHARED_FILES)[number];

/** Each skill (master subject) has one of these, shared by the agents working in that skill. */
export const SUBJECT_FILE = "subject.md";
export const MAX_SUBJECT_LINES = 100;
const SUBJECT_KEY = /^skills\/[A-Za-z0-9_-]{1,64}\/subject\.md$/;

export const subjectFileKey = (skillId: string) => `skills/${skillId}/${SUBJECT_FILE}`;
export const isSubjectKey = (value: string) => SUBJECT_KEY.test(value);
/** A file that is not one agent's own: a shared file, or a skill's subject.md. */
export const isSharedKey = (value: string) => (SHARED_FILES as readonly string[]).includes(value) || isSubjectKey(value);
/** The name to show for a stored file, without its folders. */
export const fileLabel = (key: string) => key.replace(/^(agents\/[^/]+\/(skills\/[^/]+\/)?|skills\/[^/]+\/)/, "");

export const MAX_FILE_CHARS = 20_000;
export const MAX_INDEX_LINES = 200;
export const MAX_PROFILE_LINES = 100;
export const MAX_NOTES_LINES = 200;
export const MAX_TOPIC_FILES = 30;

const TOPIC_PATH = /^topics\/[a-z0-9][a-z0-9_-]{0,49}\.md$/;

/** A path inside one agent's memory folder. Nothing else is accepted. */
export function isMemoryPath(value: string): boolean {
  return value === INDEX_FILE || TOPIC_PATH.test(value);
}

/** Why this content can't be saved to the file, or null when it can. */
export function contentProblem(file: string, content: string): string | null {
  if (content.length > MAX_FILE_CHARS) return `A file can hold ${MAX_FILE_CHARS} characters.`;
  const lines = content.trimEnd().split("\n").length;
  if (file === PROFILE_FILE && lines > MAX_PROFILE_LINES) return `The profile can hold ${MAX_PROFILE_LINES} lines. Remove or merge some first.`;
  if (isSubjectKey(file) && lines > MAX_SUBJECT_LINES) return `subject.md can hold ${MAX_SUBJECT_LINES} lines. Remove or merge some first.`;
  if (file === NOTES_FILE && lines > MAX_NOTES_LINES) return `The notes can hold ${MAX_NOTES_LINES} lines. Remove some first.`;
  if (file.endsWith(INDEX_FILE) && lines > MAX_INDEX_LINES) return `MEMORY.md can hold ${MAX_INDEX_LINES} lines. Move detail into a topic file.`;
  return null;
}

export interface TextEdit {
  old: string;
  new: string;
}

/** Applies every edit in order, or none. Each `old` must match exactly once. */
export function applyEdits(content: string, edits: readonly TextEdit[]): string {
  return edits.reduce((text, edit, i) => {
    if (!edit.old) throw new Error(`Edit ${i + 1} has no text to replace.`);
    const first = text.indexOf(edit.old);
    if (first === -1) throw new Error(`Edit ${i + 1}: that text is not in the file. Read the file again.`);
    if (text.indexOf(edit.old, first + 1) !== -1) throw new Error(`Edit ${i + 1}: that text appears more than once. Include more of the line.`);
    return text.slice(0, first) + edit.new + text.slice(first + edit.old.length);
  }, content);
}

export function appendText(content: string, text: string): string {
  const head = content.trimEnd();
  return `${head}${head ? "\n" : ""}${text.trim()}\n`;
}

export interface SectionHit {
  path: string;
  text: string;
}

/** The best matching heading sections across the files, best first. */
export function searchSections(files: readonly { path: string; content: string }[], query: string, limit = 5): SectionHit[] {
  const sections = files.flatMap(({ path, content }) =>
    content
      .split(/^(?=#{1,3} )/m)
      .filter((text) => text.trim())
      .map((text) => ({ path, text: text.trim() })),
  );
  return rankPages(
    sections.map((section, i) => ({ page: i, text: `${section.path}\n${section.text}` })),
    query,
  )
    .slice(0, limit)
    .map((i) => ({ path: sections[i].path, text: sections[i].text.slice(0, 1500) }));
}

export const DASHBOARD_STATUSES = ["open", "done", "dismissed"] as const;
export type DashboardStatus = (typeof DASHBOARD_STATUSES)[number];

export interface DashboardItem {
  id: string;
  title: string;
  from: string;
  date: string;
  note: string;
  outcome: string;
  status: DashboardStatus;
}

export const MAX_OPEN_ITEMS = 30;
const MAX_CLOSED_ITEMS = 50;
const HEADINGS: Record<DashboardStatus, string> = { open: "Open", done: "Done", dismissed: "Dismissed" };

/** One field of a dashboard line: no line breaks or separators. */
export function field(value: string, max = 200): string {
  return value.replace(/[|\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function parseDashboard(content: string): DashboardItem[] {
  let status: DashboardStatus = "open";
  return content.split("\n").flatMap((line) => {
    const heading = DASHBOARD_STATUSES.find((key) => line.trim() === `## ${HEADINGS[key]}`);
    if (heading) status = heading;
    const match = /^- \[([a-z0-9]{1,12})\] (.*)$/.exec(line);
    if (!match) return [];
    const [title = "", from = "", date = "", note = "", outcome = ""] = match[2].split("|").map((part) => part.trim());
    return title ? [{ id: match[1], title, from, date, note, outcome, status }] : [];
  });
}

export function formatDashboard(items: readonly DashboardItem[]): string {
  return DASHBOARD_STATUSES.map((status) => {
    const found = items.filter((item) => item.status === status);
    const kept = status === "open" ? found : found.slice(-MAX_CLOSED_ITEMS);
    const lines = kept.map((item) => `- [${item.id}] ${[item.title, item.from, item.date, item.note, item.outcome].map((v) => field(v, 300)).join(" | ")}`);
    return [`## ${HEADINGS[status]}`, ...lines].join("\n");
  }).join("\n\n") + "\n";
}

/** An item with the same topic, in any state, so it is not suggested twice. */
export function findSameTopic(items: readonly DashboardItem[], title: string): DashboardItem | undefined {
  const key = (value: string) => field(value).toLowerCase();
  return items.find((item) => key(item.title) === key(title));
}

/**
 * Checks dashboard.md as edited by the user or the AI and rewrites it in the stored
 * form. A line "- Topic" or "- [new] Topic" is a new item. Throws on a line it
 * can't read, so nothing typed is silently lost.
 */
export function normalizeDashboard(content: string, today: string, makeId: () => string): string {
  let status: DashboardStatus = "open";
  const ids = new Set<string>();
  const items = content.split("\n").flatMap((raw, i): DashboardItem[] => {
    const line = raw.trim();
    if (!line) return [];
    const heading = DASHBOARD_STATUSES.find((key) => line === `## ${HEADINGS[key]}`);
    if (heading) {
      status = heading;
      return [];
    }
    const match = /^- (?:\[([a-z0-9]{1,12})\] )?(.*)$/.exec(line);
    const [title = "", from = "", date = "", note = "", outcome = ""] = match ? match[2].split("|").map((part) => part.trim()) : [];
    if (!title) throw new Error(`Line ${i + 1} can't be read. Use "## Open", "## Done", "## Dismissed" or "- Topic".`);
    let id = match![1];
    if (!id || id === "new" || ids.has(id)) id = makeId();
    ids.add(id);
    return [{ id, title, from: from || "You", date: date || today, note, outcome, status }];
  });
  if (items.filter((item) => item.status === "open").length > MAX_OPEN_ITEMS) {
    throw new Error(`The dashboard can have ${MAX_OPEN_ITEMS} open items.`);
  }
  return formatDashboard(items);
}

export interface DiffLine {
  type: "same" | "add" | "remove";
  text: string;
}

/** Line by line difference (longest common subsequence). Files here are small. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const split = (text: string) => (text.trimEnd() ? text.trimEnd().split("\n") : []);
  const a = split(before);
  const b = split(after);
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ type: "same", text: a[i] });
      i += 1;
      j += 1;
    } else if (i < a.length && (j >= b.length || common[i + 1][j] >= common[i][j + 1])) {
      lines.push({ type: "remove", text: a[i++] });
    } else {
      lines.push({ type: "add", text: b[j++] });
    }
  }
  return lines;
}

export const ABILITIES = ["memory", "profile", "dashboard"] as const;
export type Ability = (typeof ABILITIES)[number];
export type Abilities = Record<Ability, boolean>;
/** `everywhere` keeps one memory for all skills, in place of one per skill. */
export type AbilityChoices = Partial<Abilities> & { everywhere?: boolean };

export interface AbilityConfig {
  owner?: string;
  personal?: unknown;
  memoryEnabled: boolean;
  profileEnabled?: boolean;
  dashboardEnabled?: boolean;
}

/**
 * What an agent may do for a user (`allowed`) and what is switched on (`on`).
 * Built-in agents allow all three; saved and personal agents only what their
 * settings switched on.
 */
export function abilitiesFor(config: AbilityConfig, choices: AbilityChoices = {}): { allowed: Abilities; on: Abilities } {
  const builtIn = Boolean(config.owner);
  // A personal agent has an owner like a built-in one, but starts with everything off.
  const allowed: Abilities = builtIn && !config.personal
      ? { memory: true, profile: true, dashboard: true }
      : { memory: config.memoryEnabled, profile: Boolean(config.profileEnabled), dashboard: Boolean(config.dashboardEnabled) };
  const fallback: Abilities = { memory: builtIn ? config.memoryEnabled : true, profile: true, dashboard: true };
  return {
    allowed,
    on: {
      memory: allowed.memory && (choices.memory ?? fallback.memory),
      profile: allowed.profile && (choices.profile ?? fallback.profile),
      dashboard: allowed.dashboard && (choices.dashboard ?? fallback.dashboard),
    },
  };
}

/**
 * The shared files an agent's switches give it. subject.md goes with the profile,
 * and only when the run is in a skill.
 */
export function sharedFiles(on: Abilities, skillId: string | null): string[] {
  return [
    ...(on.profile ? [PROFILE_FILE, ...(skillId ? [subjectFileKey(skillId)] : [])] : []),
    ...(on.dashboard ? [NOTES_FILE, DASHBOARD_FILE] : []),
  ];
}
