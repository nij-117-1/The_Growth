// src/features/gym/edge/lib/ladder.ts
/** The Edge: pure rules. The code, not the model, decides how hard each level is. No I/O. */

export interface Rule {
  id: string;
  label: string;
}

export interface Bar {
  level: number;
  seconds: number;
  maxWords: number | null;
  /** What the judge checks, one yes or no each. */
  rules: Rule[];
  /** The one thing that is new at this level. */
  change: string;
}

export interface Check extends Rule {
  met: boolean;
  note: string;
}

export interface OpenBar {
  level: number;
  /** "Will you clear this?", answered before the task was shown. */
  call: boolean;
  task: string;
  startedAt: string;
  /** Set on the first submit, so a failed judging call never makes the answer late. */
  submittedAt: string | null;
  response: string;
}

export interface Result {
  level: number;
  call: boolean;
  cleared: boolean;
  task: string;
  response: string;
  seconds: number;
  checks: Check[];
  at: string;
}

export interface Line {
  id: string;
  name: string;
  /** Highest level cleared. 0 means nothing is proven yet. */
  proven: number;
  open: OpenBar | null;
  /** Newest first. */
  history: Result[];
}

export const LIMITS = { name: 80, task: 1200, response: 4000, lines: 12, history: 100 } as const;
/** Allows for the round trip between the last keystroke and the server. */
export const GRACE_SECONDS = 5;

const rule = (id: string, label: string): Rule => ({ id, label });

interface Step {
  change: string;
  seconds?: number;
  maxWords?: number;
  rule?: Rule;
}

const STEPS: Step[] = [
  { change: "Answer it, in 5 minutes.", seconds: 300, rule: rule("answers", "Deals with exactly what the task asked.") },
  { change: "Add one concrete example.", rule: rule("example", "Gives at least one concrete, specific example.") },
  { change: "Less time: 4 minutes.", seconds: 240 },
  { change: "A ten-year-old must follow it.", rule: rule("plain", "A ten-year-old could follow it: hard words are avoided or explained.") },
  { change: "150 words at most.", maxWords: 150 },
  { change: "Answer the strongest objection.", rule: rule("objection", "States the strongest objection and answers it.") },
  { change: "Less time: 3 minutes.", seconds: 180 },
  { change: "Say where your answer fails.", rule: rule("limits", "Says honestly what the answer costs or where it stops working.") },
  { change: "100 words at most.", maxWords: 100 },
  { change: "Less time: 90 seconds.", seconds: 90 },
];

export const TOP_LEVEL = STEPS.length;

/** The one thing that is new at each level, level 1 first. For the "all levels" list. */
export const LEVEL_CHANGES: readonly string[] = STEPS.map((step) => step.change);

/** Each level keeps everything below it and changes one thing. */
export function barFor(level: number): Bar {
  const top = Math.min(TOP_LEVEL, Math.max(1, Math.floor(level) || 1));
  const bar: Bar = { level: top, seconds: 0, maxWords: null, rules: [], change: STEPS[top - 1].change };
  for (const step of STEPS.slice(0, top)) {
    if (step.seconds) bar.seconds = step.seconds;
    if (step.maxWords) bar.maxWords = step.maxWords;
    if (step.rule) bar.rules.push(step.rule);
  }
  return bar;
}

export const nextLevel = (line: Line) => Math.min(TOP_LEVEL, line.proven + 1);

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** "1 time", "3 times". */
export const times = (count: number) => (count === 1 ? "1 time" : `${count} times`);

export function secondsBetween(from: string, to: string): number {
  return Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 1000));
}

/** Time and length are checked here; the rest comes from the judge. A rule it skipped is not met. */
export function scoreChecks(bar: Bar, seconds: number, response: string, verdicts: { id: string; met: boolean; note: string }[]): Check[] {
  const checks: Check[] = [
    {
      id: "time",
      label: `Sent within ${bar.seconds} seconds.`,
      met: seconds <= bar.seconds + GRACE_SECONDS,
      note: `You took ${seconds} seconds.`,
    },
  ];
  if (bar.maxWords) {
    const words = countWords(response);
    checks.push({ id: "words", label: `At most ${bar.maxWords} words.`, met: words <= bar.maxWords, note: `You wrote ${words} words.` });
  }
  for (const item of bar.rules) {
    const verdict = verdicts.find((entry) => entry.id === item.id);
    checks.push({ ...item, met: verdict?.met ?? false, note: verdict?.note ?? "The judge did not check this." });
  }
  return checks;
}

/** Closes the open bar. Only a clear with every check met raises the line. */
export function closeBar(line: Line, checks: Check[], at: string): Line {
  const open = line.open;
  if (!open) return line;
  const cleared = checks.length > 0 && checks.every((check) => check.met);
  const result: Result = {
    level: open.level,
    call: open.call,
    cleared,
    task: open.task,
    response: open.response,
    seconds: secondsBetween(open.startedAt, open.submittedAt ?? at),
    checks,
    at,
  };
  return {
    ...line,
    proven: cleared ? Math.max(line.proven, open.level) : line.proven,
    open: null,
    history: [result, ...line.history].slice(0, LIMITS.history),
  };
}

/** How your calls compare with what happened. */
export function calls(history: Result[]) {
  const no = history.filter((item) => !item.call);
  const yes = history.filter((item) => item.call);
  return {
    saidNo: no.length,
    clearedAnyway: no.filter((item) => item.cleared).length,
    saidYes: yes.length,
    missedAnyway: yes.filter((item) => !item.cleared).length,
  };
}
