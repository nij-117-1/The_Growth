/** Pure session rules: pain, time budget, the fixed "basic" plan, and cleaning AI output. No server imports. */
import { isValidDay } from "../../practice-log/lib/dates";
import {
  LIMITS,
  PAIN_LEVELS,
  SESSION_MINUTES,
  type MakeSessionInput,
  type PainLevel,
  type SessionBlock,
  type SessionPlan,
  type TechniqueKind,
  type TechniqueView,
} from "../types";

export const SHARP_PAIN_MESSAGE =
  "No training today. Sharp pain means rest. If it persists or gets worse, see a doctor.";

export const RED_FLAG_MESSAGE =
  "Stop: no training today. Chest pain, dizziness, fainting, breathlessness or a knock to the head need medical advice first. If it is sudden, severe or happening now, call your emergency number (for example 999, 112 or 911).";

/** Symptoms that stop any session, whatever pain level was picked. Errs on the side of stopping. */
const RED_FLAGS =
  /\b(chest|heart|palpitations?|dizz(y|iness)|light[- ]?headed(ness)?|faint(ed|ing|ness)?|passed out|black(ed)?[- ]?out|breathless(ness)?|short(ness)? of breath|can'?t breathe|(hard|trouble|difficulty) (to )?breath(e|ing)|concuss(ed|ion)?|(blurred|double) vision|(hit|bang(ed)?|knock(ed)?|bump(ed)?|blow)( (to|on))?( (my|the|his|her|their))? head|head (injury|knock|bang|bump|blow|hit))\b/i;

export const hasRedFlag = (text: string): boolean => RED_FLAGS.test(text);

const MILD_NOTE = "Go slowly with no power, and stop if the pain grows.";
const MILD_MAX_ROUNDS = 2;
const MILD_TIME_SHARE = 0.6;

type Minutes = (typeof SESSION_MINUTES)[number];
/** Minutes kept for warm-up and cool-down, and how many techniques fit. */
const SHAPE: Record<Minutes, { warmup: number; cooldown: number; blocks: number }> = {
  10: { warmup: 2.5, cooldown: 1.5, blocks: 2 },
  20: { warmup: 4, cooldown: 2, blocks: 3 },
  30: { warmup: 5, cooldown: 3, blocks: 4 },
  45: { warmup: 6, cooldown: 4, blocks: 5 },
};

function shapeFor(minutes: number) {
  return SHAPE[minutes as Minutes] ?? SHAPE[SESSION_MINUTES[0]];
}

/** Seconds available for the rounds (including their rests). */
export function blockBudgetSec(minutes: number, pain: PainLevel): number {
  const shape = shapeFor(minutes);
  const full = (minutes - shape.warmup - shape.cooldown) * 60;
  return Math.floor(pain === "mild" ? full * MILD_TIME_SHARE : full);
}

const blockSec = (b: SessionBlock) => b.rounds * (b.workSec + b.restSec);
const totalSec = (blocks: readonly SessionBlock[]) => blocks.reduce((sum, b) => sum + blockSec(b), 0);

/** Estimated length of the whole session, including warm-up and cool-down. */
export function planMinutes(plan: Pick<SessionPlan, "minutes" | "blocks">): number {
  const shape = shapeFor(plan.minutes);
  return Math.max(1, Math.round(shape.warmup + shape.cooldown + totalSec(plan.blocks) / 60));
}

export type CheckedMakeInput = { ok: true; value: MakeSessionInput } | { ok: false; error: string };

/** An unknown pain level is rejected, never read as "none". */
export function checkMakeInput(raw: unknown): CheckedMakeInput {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const pain = PAIN_LEVELS.find((p) => p === r.pain);
  if (!pain) return { ok: false, error: "Say whether you have any pain today." };
  if (r.redFlag === true || (typeof r.painWhere === "string" && hasRedFlag(r.painWhere))) return { ok: false, error: RED_FLAG_MESSAGE };
  if (pain === "sharp") return { ok: false, error: SHARP_PAIN_MESSAGE };
  const minutes = SESSION_MINUTES.find((m) => m === r.minutes);
  if (!minutes) return { ok: false, error: "Choose how many minutes you have." };
  const painWhere = pain === "none" || typeof r.painWhere !== "string" ? "" : r.painWhere.trim().slice(0, LIMITS.painWhere);
  return { ok: true, value: { pain, painWhere, minutes } };
}

type Area = "upper" | "lower" | "trunk" | "head";

/** Punches that turn the back or front foot, knee and hip. */
const TURNING_PUNCHES = ["cross", "jab-cross", "lead-hook", "rear-hook", "lead-uppercut", "rear-uppercut", "jab-cross-hook"];

const AREAS: Record<Area, { words: RegExp; avoid: TechniqueKind[]; avoidIds?: string[] }> = {
  upper: {
    words: /\b(shoulders?|shoulder ?blades?|collar ?bones?|elbows?|wrists?|hands?|knuckles?|fingers?|thumbs?|arms?|forearms?|biceps?|triceps?)\b/i,
    avoid: ["punch", "combination", "defence"],
  },
  lower: {
    words: /\b(knees?|knee ?caps?|ankles?|foot|feet|toes?|heels?|legs?|hips?|calf|calves|shins?|thighs?|hamstrings?|groin|achilles|quads?)\b/i,
    avoid: ["footwork", "defence"],
    avoidIds: TURNING_PUNCHES,
  },
  trunk: {
    words: /\b(back|spine|ribs?|side|abs?|stomach|core|obliques?)\b/i,
    avoid: ["punch", "combination", "defence"],
  },
  head: { words: /\b(neck|head|jaw)\b/i, avoid: ["punch", "combination", "defence", "footwork"] },
};

function painAreas(painWhere: string): Area[] {
  return (Object.keys(AREAS) as Area[]).filter((a) => AREAS[a].words.test(painWhere));
}

/**
 * Techniques a session may use. Never locked ones. With mild pain: nothing new and nothing that
 * loads the painful area, or only the very first stance when that leaves nothing.
 */
export function allowedTechniques(views: readonly TechniqueView[], pain: PainLevel, painWhere: string): TechniqueView[] {
  if (pain === "sharp") return [];
  const unlocked = views.filter((t) => t.status !== "locked");
  if (pain === "none") return unlocked;
  const areas = painAreas(painWhere);
  const avoid = new Set(areas.flatMap((a) => AREAS[a].avoid));
  const avoidIds = new Set(areas.flatMap((a) => AREAS[a].avoidIds ?? []));
  // A place we do not recognise (or none given) could be anywhere: stand-still basics only.
  const known = unlocked.filter(
    (t) =>
      (t.status === "passed" || t.progress.timesDrilled > 0) &&
      (areas.length ? !avoid.has(t.kind) && !avoidIds.has(t.id) : t.kind === "stance"),
  );
  if (known.length) return known;
  const stance = views.find((t) => t.kind === "stance" && t.status !== "locked");
  return stance ? [stance] : [];
}

interface Move {
  text: string;
  area?: Area;
}

const WARMUP: Move[] = [
  { text: "March on the spot or walk around the room at an easy pace.", area: "lower" },
  { text: "Circle your arms, small to large, both directions.", area: "upper" },
  { text: "Turn your hips and upper body gently from side to side.", area: "trunk" },
  { text: "Look slowly left, right, up and down.", area: "head" },
  { text: "Bounce lightly on the balls of your feet.", area: "lower" },
  { text: "Breathe slowly, breathing out on each movement." },
];

const COOLDOWN: Move[] = [
  { text: "Walk slowly until your breathing settles.", area: "lower" },
  { text: "Stretch your shoulders and chest gently.", area: "upper" },
  { text: "Stretch your calves and hips without bouncing.", area: "lower" },
  { text: "Take five slow breaths." },
  { text: "Name one thing that felt right and one to work on next time." },
];

function moves(list: Move[], minutes: number, painWhere: string): string[] {
  const hurt = new Set(painAreas(painWhere));
  // Pain in an unrecognised place: keep only the moves that load nothing in particular.
  const kept = list.filter((m) => !m.area || (hurt.size > 0 && !hurt.has(m.area))).map((m) => m.text);
  return [`About ${minutes} minutes, easy pace.`, ...kept];
}

function allMoves(list: Move[], minutes: number): string[] {
  return [`About ${minutes} minutes, easy pace.`, ...list.map((m) => m.text)];
}

/** Shrinks rounds, then drops later blocks, then shortens the rest and work until the plan fits. */
function fitToBudget(blocks: SessionBlock[], budget: number): SessionBlock[] {
  const fitted = blocks.map((b) => ({ ...b }));
  while (totalSec(fitted) > budget) {
    const most = Math.max(...fitted.map((b) => b.rounds));
    if (most > LIMITS.rounds.min) {
      fitted[fitted.map((b) => b.rounds).lastIndexOf(most)]!.rounds -= 1;
    } else if (fitted.length > 1) {
      fitted.pop();
    } else {
      const only = fitted[0]!;
      only.restSec = LIMITS.restSec.min;
      only.workSec = Math.max(LIMITS.workSec.min, Math.min(only.workSec, budget - only.restSec));
      break;
    }
  }
  return fitted;
}

/** Spends any time left on more rounds, spread evenly. */
function fillBudget(blocks: SessionBlock[], budget: number, maxRounds: number): SessionBlock[] {
  for (let round = 1; round < maxRounds; round++) {
    for (const b of blocks) {
      if (b.rounds === round && totalSec(blocks) + b.workSec + b.restSec <= budget) b.rounds += 1;
    }
  }
  return blocks;
}

/** Unpassed techniques first (at most two never drilled, three on the very first day), then the passed ones drilled longest ago. */
function pickForBasic(allowed: TechniqueView[], count: number): TechniqueView[] {
  const oldestFirst = (a: TechniqueView, b: TechniqueView) =>
    (a.progress.lastDrilledOn ?? "").localeCompare(b.progress.lastDrilledOn ?? "");
  const drilling = allowed.filter((t) => t.status === "drilling").sort(oldestFirst);
  const review = allowed.filter((t) => t.status === "passed").sort(oldestFirst);
  const firstDay = !drilling.length && !review.length;
  const fresh = allowed.filter((t) => t.status === "ready").slice(0, firstDay ? 3 : 2);
  const learning = [...drilling, ...fresh];
  // Keep one place for review when there is something to review.
  const picked = learning.slice(0, review.length ? count - 1 : count);
  picked.push(...review.slice(0, count - picked.length));
  // Teaching order.
  return allowed.filter((t) => picked.includes(t));
}

function defaultInstructions(t: TechniqueView): string[] {
  return [t.drill, ...t.cues].filter(Boolean).slice(0, 5);
}

export interface PlanRequest extends MakeSessionInput {
  views: readonly TechniqueView[];
}

export type PlanContent = Pick<SessionPlan, "intro" | "warmup" | "blocks" | "cooldown">;

/** The fixed-rule plan. Null when there is nothing safe to train. */
export function buildBasicPlan({ views, pain, painWhere, minutes }: PlanRequest): PlanContent | null {
  const allowed = allowedTechniques(views, pain, painWhere);
  if (!allowed.length) return null;
  const mild = pain === "mild";
  const shape = shapeFor(minutes);
  const picked = pickForBasic(allowed, shape.blocks);
  const maxRounds = mild ? MILD_MAX_ROUNDS : LIMITS.rounds.max;
  const budget = blockBudgetSec(minutes, pain);
  const blocks = fitToBudget(
    picked.map((t) => ({
      techniqueId: t.id,
      title: t.name,
      rounds: 1,
      workSec: mild ? 90 : 120,
      restSec: 60,
      instructions: mild ? [MILD_NOTE, ...defaultInstructions(t)] : defaultInstructions(t),
      selfCheck: t.passTest,
    })),
    budget,
  );
  fillBudget(blocks, budget, maxRounds);
  return {
    intro: mild
      ? "A lighter session: only things you already know, fewer rounds, and nothing that loads the sore area. Rest if it hurts more."
      : "Today's solo session. Use a mirror or record yourself, and move slowly until each step feels clean.",
    warmup: mild ? moves(WARMUP, shape.warmup, painWhere) : allMoves(WARMUP, shape.warmup),
    blocks,
    cooldown: mild ? moves(COOLDOWN, shape.cooldown, painWhere) : allMoves(COOLDOWN, shape.cooldown),
  };
}

/** Claims the AI watched them, or unsafe training. Always dropped. */
const UNSAFE =
  /\b(i (can )?(see|saw|watched|noticed)|your (form|technique) (was|looked|(is|looks) (great|good|excellent|perfect|solid|clean|correct|better|improving))|(heavy|punching) bags?|(hit|punch|strike)(ing)? (a|the) (wall|bag|tree|door)|dumbbells?|kettlebells?|weights|weighted|(push|train|work) through (the |any )?(pain|discomfort)|ignore (the |any )?(pain|discomfort)|full (power|force)|as hard as|max(imum)? (power|force))\b/i;

/** Lines that send the learner to other people. Dropped unless they are a safety referral. */
const OTHER_PEOPLE = /\b(coach(es)?|trainers?|instructors?|partners?|spar(ring)?)\b/i;

/** Names a qualified person, or says not to do it without one. */
const SUPERVISION =
  /\b((qualified|certified|accredited|trained|swimming|lifesaving|first[- ]aid)( \w+)? (coach|instructor|teacher|trainer)s?|(only|never|not|don'?t)\b[^.;]*\b(with|without|under)\b[^.;]*\b(coach|instructor|teacher)|lifeguards?|in[- ]person (class|course|lesson))\b/i;

/** What makes supervision a matter of safety. */
const RISK =
  /\b(water|swim(s|ming)?|pool|sea|river|lake|div(e|ing)|first[- ]aid|cpr|chok\w*|bleed\w*|spar(ring)?|contact|grabs?|holds?|throws?|chokes?|weapons?|self[- ]defen[cs]e|safe(ly|ty)?|injur\w*)\b/i;

/** Harmless wording that would otherwise match: "no partner needed", "never push through pain", shoes. */
const HARMLESS =
  /\b(no|without|never|avoid|don'?t|do not)( use| using| need( for)?)?( a| an| any| the)? (coach|partner|sparring|(heavy|punching) bags?|weights|dumbbells?|full (power|force)|(push|train|work) through (the |any )?(pain|discomfort)|ignore (the |any )?(pain|discomfort))( or( a| an)? (coach|partner))?\b(?![^.;]*\b(instructor|lifeguard|qualified)\b)|\b(wear|wearing|in)( your)? trainers\b/gi;

/** True for a sentence that sends the learner to qualified supervision for safety. */
export const isSafetyReferral = (text: string): boolean => SUPERVISION.test(text) && RISK.test(text);

/** One trimmed line, or "" when it breaks the solo and safety rules above. Safety referrals are kept. */
export function safeLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const text = value.trim().slice(0, max);
  const rest = text.replace(HARMLESS, "");
  if (UNSAFE.test(rest)) return "";
  return OTHER_PEOPLE.test(rest) && !isSafetyReferral(text) ? "" : text;
}

function lines(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => safeLine(v, 300)).filter(Boolean).slice(0, maxItems);
}

function clamp(value: unknown, { min, max }: { min: number; max: number }): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min;
}

/** Applies every rule to the model's answer. Null when no usable block is left. */
export function sanitizeAiPlan(raw: unknown, request: PlanRequest): PlanContent | null {
  const { views, pain, painWhere, minutes } = request;
  const basic = buildBasicPlan(request);
  if (!basic || !raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const byId = new Map(allowedTechniques(views, pain, painWhere).map((t) => [t.id, t]));
  const mild = pain === "mild";
  const used = new Set<string>();
  const blocks = (Array.isArray(r.blocks) ? r.blocks : []).flatMap((item): SessionBlock[] => {
    const b = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const t = typeof b.techniqueId === "string" ? byId.get(b.techniqueId) : undefined;
    if (!t || used.has(t.id)) return [];
    used.add(t.id);
    // With pain, the model only picks techniques and timing: its wording could load the sore area.
    const own = mild ? [] : lines(b.instructions, 6);
    const instructions = own.length ? own : defaultInstructions(t);
    return [
      {
        techniqueId: t.id,
        title: t.name,
        rounds: clamp(b.rounds, mild ? { min: LIMITS.rounds.min, max: MILD_MAX_ROUNDS } : LIMITS.rounds),
        workSec: clamp(b.workSec, mild ? { min: LIMITS.workSec.min, max: 120 } : LIMITS.workSec),
        restSec: clamp(b.restSec, mild ? { min: 60, max: LIMITS.restSec.max } : LIMITS.restSec),
        instructions: mild ? [MILD_NOTE, ...instructions] : instructions,
        selfCheck: (mild ? "" : safeLine(b.selfCheck, 300)) || t.passTest,
      },
    ];
  });
  if (!blocks.length) return null;
  const warmup = mild ? [] : lines(r.warmup, 8);
  const cooldown = mild ? [] : lines(r.cooldown, 8);
  return {
    intro: (mild ? "" : safeLine(r.intro, 600)) || basic.intro,
    warmup: warmup.length ? warmup : basic.warmup,
    blocks: fillBudget(
      fitToBudget(blocks, blockBudgetSec(minutes, pain)),
      blockBudgetSec(minutes, pain),
      mild ? MILD_MAX_ROUNDS : LIMITS.rounds.max,
    ),
    cooldown: cooldown.length ? cooldown : basic.cooldown,
  };
}

/** Reads a stored plan defensively. Returns null when it is unusable. */
export function normalizePlan(raw: unknown): SessionPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 400)).filter(Boolean).slice(0, 12) : []);
  const id = str(r.id, 60);
  const pain = PAIN_LEVELS.find((p) => p === r.pain);
  const minutes = SESSION_MINUTES.find((m) => m === r.minutes);
  if (!id || !isValidDay(r.date) || !pain || pain === "sharp" || !minutes || !Array.isArray(r.blocks)) return null;
  const blocks = r.blocks.flatMap((item): SessionBlock[] => {
    const b = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const techniqueId = str(b.techniqueId, 80);
    if (!techniqueId) return [];
    return [
      {
        techniqueId,
        title: str(b.title, 120),
        rounds: clamp(b.rounds, LIMITS.rounds),
        workSec: clamp(b.workSec, LIMITS.workSec),
        restSec: clamp(b.restSec, LIMITS.restSec),
        instructions: list(b.instructions),
        selfCheck: str(b.selfCheck, 400),
      },
    ];
  });
  if (!blocks.length) return null;
  const plan: SessionPlan = {
    id,
    date: r.date,
    pain,
    painWhere: str(r.painWhere, LIMITS.painWhere),
    minutes,
    intro: str(r.intro, 600),
    warmup: list(r.warmup),
    blocks,
    cooldown: list(r.cooldown),
    source: r.source === "ai" ? "ai" : "basic",
    createdAt: str(r.createdAt, 40),
  };
  const completedAt = str(r.completedAt, 40);
  if (completedAt) plan.completedAt = completedAt;
  return plan;
}
