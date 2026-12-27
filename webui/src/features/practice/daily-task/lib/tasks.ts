/** Pure rules for Task of the Day: input checks, history, the no-AI choices and AI clean-up. No server imports. */
import { isValidDay } from "../../practice-log/lib/dates";
import { safeLine } from "../../martial-arts/lib/plan";
import type { SkillRisk } from "../../../master-subject/lib/risk";
import { MASTER_SUBJECT_LEVELS, type MasterSubjectKind } from "../../../master-subject/types";
import {
  FEELS,
  HISTORY_SIZE,
  LIMITS,
  OPTION_KINDS,
  PAIN_LEVELS,
  TASK_MINUTES,
  type DailyTask,
  type Offer,
  type Pain,
  type TaskForm,
  type TaskOption,
} from "../types";

export const SHARP_PAIN_MESSAGE = "No task today. Sharp pain means rest. If it persists or gets worse, see a doctor.";
const LIGHT_MINUTES = 5;

export interface TaskState {
  form: TaskForm | null;
  offer: Offer | null;
  history: DailyTask[];
}

const record = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Knowledge subjects have no body strain to ask about. */
export const asksAboutPain = (kind: MasterSubjectKind) => kind !== "knowledge";
const isBodily = (kind: MasterSubjectKind) => kind === "physical" || kind === "mixed";

export function checkForm(raw: unknown): TaskForm | null {
  const r = record(raw);
  const level = MASTER_SUBJECT_LEVELS.find((l) => l === r.level);
  const minutes = TASK_MINUTES.find((m) => m === r.minutes);
  if (!level || !minutes) return null;
  return { level, minutes, focus: text(r.focus, LIMITS.focus), have: text(r.have, LIMITS.have), custom: text(r.custom, LIMITS.custom) };
}

/** An unknown pain level is rejected, never read as "none". */
export function checkPain(raw: unknown): Pain | null {
  const r = record(raw);
  const level = PAIN_LEVELS.find((p) => p === r.level);
  if (!level) return null;
  return { level, where: level === "none" ? "" : text(r.where, LIMITS.painWhere) };
}

function toOption(raw: unknown): TaskOption | null {
  const r = record(raw);
  const id = text(r.id, 60);
  const kind = OPTION_KINDS.find((k) => k === r.kind);
  const title = text(r.title, 120);
  const steps = (Array.isArray(r.steps) ? r.steps : []).map((s) => text(s, 300)).filter(Boolean).slice(0, 6);
  const minutes = TASK_MINUTES.find((m) => m === r.minutes);
  if (!id || !kind || !title || !steps.length || !minutes) return null;
  return { id, kind, title, why: text(r.why, 300), steps, selfCheck: text(r.selfCheck, 300), minutes };
}

/** Reads stored JSON defensively. Unusable entries are dropped. */
export function normalizeState(raw: unknown): TaskState {
  const r = record(raw);
  const history = (Array.isArray(r.history) ? r.history : []).flatMap((item): DailyTask[] => {
    const h = record(item);
    const option = toOption(h);
    const pain = PAIN_LEVELS.find((p) => p === h.pain);
    const status = (["open", "done", "skipped"] as const).find((s) => s === h.status);
    if (!option || !pain || !status || !isValidDay(h.date)) return [];
    const task: DailyTask = { ...option, date: h.date, pain, status };
    const feel = FEELS.find((f) => f === h.feel);
    if (feel) task.feel = feel;
    const note = text(h.note, LIMITS.note);
    if (note) task.note = note;
    return [task];
  });
  const o = record(r.offer);
  const options = (Array.isArray(o.options) ? o.options : []).flatMap((x) => toOption(x) ?? []);
  const pain = PAIN_LEVELS.find((p) => p === o.pain);
  const offer: Offer | null =
    options.length && pain && isValidDay(o.date) ? { date: o.date, pain, source: o.source === "ai" || o.source === "fixed" ? o.source : "basic", options } : null;
  return { form: checkForm(r.form), offer, history: history.slice(0, HISTORY_SIZE) };
}

/** Today's task replaces any other unfinished one for today. Only the newest few are kept. */
export function startTask(history: readonly DailyTask[], option: TaskOption, id: string, date: string, pain: DailyTask["pain"]): DailyTask[] {
  const task: DailyTask = { ...option, id, date, pain, status: "open" };
  return [task, ...withdrawOpen(history, date)].slice(0, HISTORY_SIZE);
}

export function withdrawOpen(history: readonly DailyTask[], date: string): DailyTask[] {
  return history.filter((t) => !(t.status === "open" && t.date === date));
}

const DRY_LAND: Record<"water" | "first-aid", [string, string[], string][]> = {
  water: [
    ["Learn one water safety rule", ["Read one safety step on your swimming ladder.", "Say it aloud from memory."], "You can explain it without looking."],
    ["Practise the rescue decision", ["Picture someone in trouble in the water.", "Say what you would do: call for help, then reach or throw. Do not go in."], "Your first action was calling for help."],
    ["Plan your next supervised swim", ["Find a lifeguarded pool or a lesson time.", "Note who will go with you."], "You have a place, a time and a person."],
  ],
  "first-aid": [
    ["Recall the first actions", ["Open your first aid ladder and read one step.", "Close it and say the first two actions aloud."], "Calling for help was one of them."],
    ["Say the emergency call out loud", ["Picture someone unresponsive on the floor.", "Say what you would do first, and where you are."], "You said to call for help first."],
    ["Check your course date", ["Find your first aid course or certificate.", "Note when your course is, or when your certificate expires."], "You know the next date."],
  ],
};

/** Water and first aid subjects get only these dry-land choices, never AI-written practice. */
export function supervisedOptions(risk: SkillRisk | null, minutes: TaskForm["minutes"]): TaskOption[] | null {
  if (risk !== "water" && risk !== "first-aid") return null;
  return DRY_LAND[risk].map(([title, steps, selfCheck], i) => ({
    id: `fixed-${i}`,
    kind: OPTION_KINDS[i]!,
    title,
    why: "Safe to do alone, on dry land. Practical skills need a qualified instructor.",
    steps,
    selfCheck,
    minutes: i === 2 ? LIGHT_MINUTES : minutes,
  }));
}

/** Fixed choices used when the AI is unavailable. They never invent technique for the subject. */
export function basicOptions(name: string, kind: MasterSubjectKind, form: TaskForm, pain: Pain, history: readonly DailyTask[]): TaskOption[] {
  const watch: TaskOption = {
    id: "basic-light",
    kind: "light",
    title: `Watch and note: one short ${name} lesson`,
    why: "A small step for a tired day, with nothing to strain.",
    steps: ["Watch one short instructional video.", "Write down two details to try next time."],
    selfCheck: "You can say both details without looking.",
    minutes: LIGHT_MINUTES,
  };
  // With pain, fixed rules cannot tell which practice is safe, so only the no-movement choice is offered.
  if (pain.level !== "none") return [watch];
  const hard = history.find((t) => t.feel === "hard" || t.status === "skipped");
  const focus = form.focus || (kind === "knowledge" ? "one idea you are learning" : "one basic you are learning");
  const warm = isBodily(kind) ? ["Warm up gently for two minutes."] : [];
  const review: TaskOption = {
    id: "basic-review",
    kind: "review",
    title: hard ? `Again, smaller: ${hard.title}`.slice(0, 120) : `Review the last thing you practised in ${name}`,
    why: hard ? "You found this hard or skipped it." : "Going back keeps it from fading.",
    steps: [...warm, ...(hard ? ["Do only the first part, slowly.", ...hard.steps.slice(0, 2)] : ["Pick one thing you did recently.", "Do it slowly three times."])],
    selfCheck: "The third try is cleaner than the first.",
    minutes: form.minutes,
  };
  const next: TaskOption = {
    id: "basic-next",
    kind: "next",
    title: `Practise ${focus}`.slice(0, 120),
    why: "One clear focus is easier to improve than many.",
    steps: [...warm, "Do it slowly and notice one thing to fix.", "Repeat, working only on that fix."],
    selfCheck: "Record yourself and compare the first and last try.",
    minutes: form.minutes,
  };
  return [review, next, watch];
}

/** Applies the rules to the model's answer: one option per kind (or only one when adjusting a task). */
export function cleanOptions(raw: unknown, kind: MasterSubjectKind, form: TaskForm, adjusting: boolean): TaskOption[] {
  const clean = (v: unknown, max: number) => (isBodily(kind) ? safeLine(v, max) : text(v, max));
  const used = new Set<string>();
  const options = (Array.isArray(raw) ? raw : []).flatMap((item): TaskOption[] => {
    const r = record(item);
    const optionKind = OPTION_KINDS.find((k) => k === r.kind);
    const title = clean(r.title, 120);
    const steps = (Array.isArray(r.steps) ? r.steps : []).map((s) => clean(s, 300)).filter(Boolean).slice(0, 6);
    if (!optionKind || used.has(optionKind) || !title || !steps.length) return [];
    used.add(optionKind);
    return [
      {
        id: `ai-${optionKind}`,
        kind: optionKind,
        title,
        why: clean(r.why, 300),
        steps,
        selfCheck: clean(r.selfCheck, 300),
        minutes: optionKind === "light" ? LIGHT_MINUTES : form.minutes,
      },
    ];
  });
  return options.slice(0, adjusting ? 1 : 3);
}
