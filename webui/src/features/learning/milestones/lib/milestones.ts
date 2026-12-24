// src/features/learning/milestones/lib/milestones.ts
/**
 * Pure logic for milestones: normalising stored data, ordering, status transitions,
 * progress, validation, the portfolio, the summary and the Markdown export. No storage,
 * no clock (callers pass `now`), no "server-only", so it can be tested in plain Node.
 */
import {
  EVIDENCE_KINDS,
  LIMITS,
  MILESTONE_STATUSES,
  VERIFICATION_LABELS,
  VERIFICATION_METHODS,
  EVIDENCE_LABELS,
  type Evidence,
  type EvidenceDraft,
  type Milestone,
  type MilestoneDraft,
  type MilestoneStatus,
  type VerificationMethod,
} from "../types";

// ---------------------------------------------------------------- helpers

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function iso(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : value;
}

function oneOf<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  return typeof value === "string" && (list as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** True for an absolute http or https address. */
export function isSafeUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- normalising stored data

function normalizeEvidence(raw: unknown): Evidence | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = text(r.id, 100);
  const createdAt = iso(r.createdAt);
  if (!id || !createdAt) return null;
  const kind = oneOf(EVIDENCE_KINDS, r.kind, "note");
  const url = text(r.url, LIMITS.url);
  const body = text(r.text, LIMITS.evidenceText);
  if (kind === "link" && !isSafeUrl(url)) return null;
  if (kind !== "link" && !body) return null;
  return { id, kind, text: body, ...(kind === "link" ? { url } : {}), createdAt };
}

/** Reads one stored record. Returns null when it is unusable. Junk fields are repaired, not trusted. */
export function normalizeMilestone(raw: unknown): Milestone | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = text(r.id, 100);
  const title = text(r.title, LIMITS.title);
  const criterion = text(r.criterion, LIMITS.criterion);
  const createdAt = iso(r.createdAt);
  if (!id || !title || !criterion || !createdAt) return null;
  const status = oneOf(MILESTONE_STATUSES, r.status, "not_started");
  const achievedAt = status === "achieved" ? (iso(r.achievedAt) ?? createdAt) : null;
  const evidence = (Array.isArray(r.evidence) ? r.evidence : [])
    .map(normalizeEvidence)
    .filter((e): e is Evidence => e !== null)
    .slice(0, LIMITS.maxEvidence);
  const treeId = text(r.treeId, 100);
  const nodeId = text(r.nodeId, 100);
  const subjectId = text(r.masterSubjectId, 100);
  return {
    id,
    title,
    skill: text(r.skill, LIMITS.skill),
    ...(treeId ? { treeId } : {}),
    ...(treeId && nodeId ? { nodeId } : {}),
    criterion,
    verification: oneOf(VERIFICATION_METHODS, r.verification, "self-check"),
    status,
    achievedAt,
    order: typeof r.order === "number" && Number.isFinite(r.order) ? r.order : 0,
    evidence,
    ...(subjectId ? { masterSubjectId: subjectId } : {}),
    createdAt,
    updatedAt: iso(r.updatedAt) ?? createdAt,
  };
}

export function normalizeList(raw: unknown): Milestone[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeMilestone).filter((m): m is Milestone => m !== null);
}

// ---------------------------------------------------------------- ordering

/** Lowest order first. Ties keep creation order, so the result is stable. */
export function sortMilestones(list: readonly Milestone[]): Milestone[] {
  return [...list].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

/** Renumbers 0..n-1 in the current sort order. */
export function renumber(list: readonly Milestone[]): Milestone[] {
  return sortMilestones(list).map((m, index) => (m.order === index ? m : { ...m, order: index }));
}

/** The order value for a milestone added at the end. */
export function nextOrder(list: readonly Milestone[]): number {
  return list.length === 0 ? 0 : Math.max(...list.map((m) => m.order)) + 1;
}

/** Moves one milestone up (-1) or down (+1) in the ladder. Unknown ids and the ends leave the list unchanged. */
export function moveMilestone(list: readonly Milestone[], id: string, direction: -1 | 1): Milestone[] {
  const sorted = renumber(list);
  const from = sorted.findIndex((m) => m.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= sorted.length) return sorted;
  const next = [...sorted];
  [next[from], next[to]] = [next[to], next[from]];
  return next.map((m, index) => (m.order === index ? m : { ...m, order: index }));
}

// ---------------------------------------------------------------- status transitions

const TRANSITIONS: Record<MilestoneStatus, readonly MilestoneStatus[]> = {
  not_started: ["working", "achieved"],
  working: ["not_started", "achieved"],
  // Undo from achieved goes back to "working", never straight to "not started".
  achieved: ["working"],
};

export function canTransition(from: MilestoneStatus, to: MilestoneStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Changes the status. achievedAt is set on achieving and cleared on undo. Throws on an illegal move. */
export function transitionMilestone(milestone: Milestone, to: MilestoneStatus, now: string): Milestone {
  if (milestone.status === to) return milestone;
  if (!canTransition(milestone.status, to)) {
    throw new Error(`A milestone cannot move from "${milestone.status}" to "${to}".`);
  }
  return { ...milestone, status: to, achievedAt: to === "achieved" ? now : null, updatedAt: now };
}

// ---------------------------------------------------------------- progress

export function progressPercent(list: readonly Pick<Milestone, "status">[]): number {
  if (list.length === 0) return 0;
  const done = list.filter((m) => m.status === "achieved").length;
  return Math.round((done / list.length) * 100);
}

/** The first milestone in ladder order that is not achieved yet. */
export function nextMilestone(list: readonly Milestone[]): Milestone | null {
  return sortMilestones(list).find((m) => m.status !== "achieved") ?? null;
}

export interface MilestonesSummary {
  total: number;
  achieved: number;
  inProgress: number;
  nextMilestoneTitle: string | null;
  lastAchievedAt: string | null;
  evidenceCount: number;
}

export function computeSummary(list: readonly Milestone[]): MilestonesSummary {
  const achieved = list.filter((m) => m.status === "achieved");
  const last = achieved.map((m) => m.achievedAt).filter((d): d is string => !!d).sort().at(-1) ?? null;
  return {
    total: list.length,
    achieved: achieved.length,
    inProgress: list.filter((m) => m.status === "working").length,
    nextMilestoneTitle: nextMilestone(list)?.title ?? null,
    lastAchievedAt: last,
    evidenceCount: list.reduce((n, m) => n + m.evidence.length, 0),
  };
}

// ---------------------------------------------------------------- validation

export type Validation<T> = { ok: true; value: T } | { ok: false; error: string; field?: keyof MilestoneDraft };

/** Checks a milestone the learner typed or accepted. Trims and bounds every field. */
export function validateDraft(input: Partial<MilestoneDraft> | null | undefined): Validation<MilestoneDraft> {
  const title = text(input?.title, 1000);
  const skill = text(input?.skill, 1000);
  const criterion = text(input?.criterion, 5000);
  if (!title) return { ok: false, error: "Give the milestone a title.", field: "title" };
  if (title.length > LIMITS.title) return { ok: false, error: `Keep the title under ${LIMITS.title} characters.`, field: "title" };
  if (skill.length > LIMITS.skill) return { ok: false, error: `Keep the skill under ${LIMITS.skill} characters.`, field: "skill" };
  if (criterion.length < 10) return { ok: false, error: 'Describe what you can do, for example "Can hold a 3-round pad session with correct guard".', field: "criterion" };
  if (criterion.length > LIMITS.criterion) return { ok: false, error: `Keep the criterion under ${LIMITS.criterion} characters.`, field: "criterion" };
  if (!(VERIFICATION_METHODS as readonly string[]).includes(input?.verification ?? "")) {
    return { ok: false, error: "Choose how this will be verified.", field: "verification" };
  }
  const treeId = text(input?.treeId, 100);
  const nodeId = text(input?.nodeId, 100);
  if (nodeId && !treeId) return { ok: false, error: "A skill node needs its skill tree." };
  return {
    ok: true,
    value: {
      title,
      skill,
      criterion,
      verification: input!.verification as VerificationMethod,
      ...(treeId ? { treeId } : {}),
      ...(nodeId ? { nodeId } : {}),
    },
  };
}

export function validateEvidence(input: Partial<EvidenceDraft> | null | undefined): Validation<EvidenceDraft> {
  const kind = oneOf(EVIDENCE_KINDS, input?.kind, "note");
  const body = text(input?.text, 100000);
  if (body.length > LIMITS.evidenceText) return { ok: false, error: `Keep this under ${LIMITS.evidenceText} characters.` };
  if (kind === "link") {
    const url = text(input?.url, 100000);
    if (!url) return { ok: false, error: "Paste the link." };
    if (url.length > LIMITS.url) return { ok: false, error: `Keep the link under ${LIMITS.url} characters.` };
    if (!isSafeUrl(url)) return { ok: false, error: "The link must start with http:// or https://." };
    return { ok: true, value: { kind, text: body, url } };
  }
  if (!body) return { ok: false, error: kind === "reflection" ? "Write your reflection." : "Write the note." };
  return { ok: true, value: { kind, text: body } };
}

// ---------------------------------------------------------------- portfolio and Markdown

/** Achieved milestones, oldest achievement first. */
export function portfolioOf(list: readonly Milestone[]): Milestone[] {
  return list
    .filter((m) => m.status === "achieved" && m.achievedAt)
    .sort((a, b) => (a.achievedAt as string).localeCompare(b.achievedAt as string) || a.order - b.order);
}

/** Quotes user text line by line, so a line such as "## x" or "---" cannot become a heading or a card split. */
function quote(value: string): string {
  return value
    .split(/\r?\n/)
    .map((line) => `> ${line}`.trimEnd())
    .join("\n");
}

function inline(value: string): string {
  return value.replace(/\s+/g, " ").replace(/([\\`*_[\]<>#|])/g, "\\$1").trim();
}

function day(value: string): string {
  return value.slice(0, 10);
}

/**
 * The portfolio as Markdown: one "##" section per achieved milestone (date order), with its
 * "can do" statement, verification and evidence. User text is quoted, so the card splitter
 * and the renderer treat it as plain content.
 */
export function portfolioMarkdown(list: readonly Milestone[], subjectName?: string): string {
  const items = portfolioOf(list);
  const heading = subjectName?.trim() ? `# Portfolio: ${inline(subjectName)}` : "# Portfolio";
  if (items.length === 0) return `${heading}\n\nNo milestones achieved yet.\n`;
  const blocks = items.map((m) => {
    const lines = [
      `## ${day(m.achievedAt as string)}: ${inline(m.title)}`,
      "",
      `**Can do:** ${inline(m.criterion)}`,
      "",
      `**Skill:** ${inline(m.skill) || "Not set"} · **Verified by:** ${VERIFICATION_LABELS[m.verification]}`,
    ];
    if (m.evidence.length === 0) {
      lines.push("", "_No evidence attached._");
    } else {
      for (const e of [...m.evidence].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
        lines.push("", `**${EVIDENCE_LABELS[e.kind]}** (${day(e.createdAt)})`);
        if (e.kind === "link" && e.url) {
          lines.push("", `[${inline(e.text) || inline(e.url)}](<${e.url.replace(/[<>\s]/g, encodeURIComponent)}>)`);
        } else {
          lines.push("", quote(e.text));
        }
      }
    }
    return lines.join("\n");
  });
  return [heading, "", ...blocks.flatMap((b) => [b, ""])].join("\n").trimEnd() + "\n";
}

// ---------------------------------------------------------------- creating and editing records

/** Builds new milestones from accepted drafts, appended after the current ladder. */
export function appendDrafts(
  current: readonly Milestone[],
  drafts: readonly MilestoneDraft[],
  now: string,
  subjectId: string,
  newId: () => string,
): Milestone[] {
  let order = nextOrder(current);
  const added = drafts.map((d): Milestone => ({
    id: newId(),
    ...d,
    status: "not_started",
    achievedAt: null,
    order: order++,
    evidence: [],
    masterSubjectId: subjectId,
    createdAt: now,
    updatedAt: now,
  }));
  return [...sortMilestones(current), ...added];
}

/** Applies edited fields. Changing the tree link clears a node that belonged to the old tree. */
export function applyDraft(milestone: Milestone, draft: MilestoneDraft, now: string): Milestone {
  const { treeId: _t, nodeId: _n, ...rest } = milestone;
  void _t;
  void _n;
  return {
    ...rest,
    title: draft.title,
    skill: draft.skill,
    criterion: draft.criterion,
    verification: draft.verification,
    ...(draft.treeId ? { treeId: draft.treeId } : {}),
    ...(draft.treeId && draft.nodeId ? { nodeId: draft.nodeId } : {}),
    updatedAt: now,
  };
}

export function addEvidenceTo(milestone: Milestone, draft: EvidenceDraft, id: string, now: string): Milestone {
  if (milestone.evidence.length >= LIMITS.maxEvidence) {
    throw new Error(`A milestone can hold up to ${LIMITS.maxEvidence} pieces of evidence.`);
  }
  const item: Evidence = { id, kind: draft.kind, text: draft.text, ...(draft.kind === "link" ? { url: draft.url } : {}), createdAt: now };
  return { ...milestone, evidence: [...milestone.evidence, item], updatedAt: now };
}

export function removeEvidenceFrom(milestone: Milestone, evidenceId: string, now: string): Milestone {
  return { ...milestone, evidence: milestone.evidence.filter((e) => e.id !== evidenceId), updatedAt: now };
}

/** A soft hint (not an error) when a criterion does not read as an observable "can do" statement. */
export function criterionHint(criterion: string): string | null {
  const c = criterion.trim();
  if (c.length < 10) return null;
  return /^(i\s+)?can\s/i.test(c) ? null : 'Tip: start with "Can …" and describe something someone could watch you do.';
}
