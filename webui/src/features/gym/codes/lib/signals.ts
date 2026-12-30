/**
 * Signal Desk: a set of messages, some hiding a code and some innocent. Built from a seed, so the
 * server can mark a set without sending the key to the browser. Pure.
 */
import { createRng, type Rng } from "../../think/lib/rng";
import { readyScene } from "./cases";
import { CODE_KINDS, encrypt, LINES, solutionSteps, type Cipher, type CodeKind, type Level } from "./ciphers";

export const SET_SIZE = 8;

/** Codes subtle enough to sit among ordinary messages. Morse and Polybius would be obvious. */
export const SIGNAL_KINDS: Record<Level, readonly CodeKind[]> = {
  1: ["reversed", "first-letters"],
  2: ["reversed", "first-letters", "caesar", "atbash"],
  3: ["first-letters", "caesar", "atbash", "numbers"],
};

/** Innocent messages that look odd, each with the reason it is clean. */
export const DECOYS: readonly (readonly [text: string, why: string])[] = [
  ["Rack PDU-07B: FW v2.4.1 installed, reboot pending.", "Equipment labels and a version number. Every part has an ordinary meaning."],
  ["Parts 41-33-58 and 29-47-60 received at bay 3.", "Several numbers are above 26, so they cannot stand for letters this way."],
  ["EOD report ETA 1730, pls cc QA and HSE.", "Common workplace abbreviations."],
  ["Bins QZX-14, KRT-09 and WVN-22 moved to the annex.", "Stock identifiers inside a sentence that reads normally."],
  ["Ext. 4471 now forwards to desk 12-B until the 30th.", "A routine phone change. The numbers match their context."],
  ["RMA #55-31-48 approved; ship the PSU back by courier.", "A return reference, with numbers above 26."],
  ["Kwame and Siobhan swap shifts; Ngozi covers Sunday.", "Unfamiliar names are not a code."],
  ["The blue folder is for audit; the grey one stays here.", "It sounds pointed, but nothing in the form of the text hides anything."],
  ["SLA breach on TKT-90213: escalate to L3 per SOP 8.", "Dense jargon, all of it standard."],
  ["Lunch order closes at 11. No late changes this time.", "Plain message. Its first letters and letter patterns show nothing."],
];

export interface Signal {
  text: string;
  coded: boolean;
  /** Why it is coded or clean, shown after marking. */
  why: string[];
  /** The code used, when coded. */
  kind?: CodeKind;
}

function codedSignal(rng: Rng, kind: CodeKind): Signal {
  const cipher: Cipher = { kind, plaintext: readyScene(kind, rng.int(0, 999)).message, shift: kind === "caesar" ? rng.int(1, 25) : 0 };
  return { text: encrypt(cipher), coded: true, why: solutionSteps(cipher), kind };
}

/** A report with the same routine lines a first-letter message uses, in an order that spells nothing. */
function cleanReport(rng: Rng): Signal {
  const lines = rng.shuffle(Object.values(LINES)).slice(0, rng.int(4, 6));
  return { text: lines.join("\n"), coded: false, why: ["The first letters of the lines spell nothing."] };
}

export function buildSet(seed: number, level: Level): Signal[] {
  const rng = createRng(seed);
  // 3 to 5 coded, so counting what is left gives nothing away.
  const coded = rng.int(3, 5);
  const signals: Signal[] = [];
  const add = (make: () => Signal) => {
    let next = make();
    // No repeated text, and no hidden message twice: solving one would give the other away.
    while (signals.some((s) => s.text === next.text || (next.kind && s.why.at(-1) === next.why.at(-1)))) next = make();
    signals.push(next);
  };
  const kinds = rng.shuffle(SIGNAL_KINDS[level]);
  for (let i = 0; i < coded; i++) add(() => codedSignal(rng, kinds[i % kinds.length]));
  add(() => cleanReport(rng));
  for (const [text, why] of rng.shuffle(DECOYS).slice(0, SET_SIZE - signals.length)) signals.push({ text, coded: false, why: [why] });
  return rng.shuffle(signals);
}

export interface Score {
  /** Coded messages flagged. */
  hits: number;
  /** Coded messages passed as clean. */
  misses: number;
  /** Clean messages flagged. */
  falseAlarms: number;
  /** Clean messages passed. */
  cleared: number;
}

export function score(signals: readonly Signal[], flagged: readonly boolean[]): Score {
  const total: Score = { hits: 0, misses: 0, falseAlarms: 0, cleared: 0 };
  signals.forEach((signal, i) => {
    if (signal.coded) total[flagged[i] ? "hits" : "misses"]++;
    else total[flagged[i] ? "falseAlarms" : "cleared"]++;
  });
  return total;
}

export interface SetDetail {
  level: Level;
  /** For each code that appeared: how many messages, and how many were flagged. */
  kinds: Partial<Record<CodeKind, { seen: number; caught: number }>>;
}

export function setDetail(signals: readonly Signal[], flagged: readonly boolean[], level: Level): SetDetail {
  const kinds: SetDetail["kinds"] = {};
  signals.forEach(({ kind }, i) => {
    if (!kind) return;
    const before = kinds[kind] ?? { seen: 0, caught: 0 };
    kinds[kind] = { seen: before.seen + 1, caught: before.caught + (flagged[i] ? 1 : 0) };
  });
  return { level, kinds };
}

export interface RecentSet {
  level: Level;
  right: number;
  total: number;
}

export interface SignalRecord extends Score {
  /** Sets already counted, newest last. */
  done: string[];
  /** The latest sets, newest last. Absent in records saved before this was kept. */
  recent?: RecentSet[];
  kinds?: SetDetail["kinds"];
}

export const RECENT_SETS = 12;

export function normalizeRecord(value: unknown): SignalRecord {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<SignalRecord>;
  const count = (n: unknown) => (typeof n === "number" && n > 0 ? Math.floor(n) : 0);
  const record: SignalRecord = {
    hits: count(raw.hits),
    misses: count(raw.misses),
    falseAlarms: count(raw.falseAlarms),
    cleared: count(raw.cleared),
    done: Array.isArray(raw.done) ? raw.done.filter((id) => typeof id === "string").slice(-200) : [],
  };
  const recent = (Array.isArray(raw.recent) ? raw.recent : [])
    .filter((set) => set && [1, 2, 3].includes(set.level) && count(set.total) > 0)
    .map((set) => ({ level: set.level, right: Math.min(count(set.right), count(set.total)), total: count(set.total) }));
  if (recent.length) record.recent = recent.slice(-RECENT_SETS);
  const kinds: SetDetail["kinds"] = {};
  for (const kind of CODE_KINDS) {
    const seen = count(raw.kinds?.[kind]?.seen);
    if (seen) kinds[kind] = { seen, caught: Math.min(count(raw.kinds?.[kind]?.caught), seen) };
  }
  if (Object.keys(kinds).length) record.kinds = kinds;
  return record;
}

export function addSet(record: SignalRecord, id: string, result: Score & Partial<SetDetail>): SignalRecord {
  if (record.done.includes(id)) return record;
  const next: SignalRecord = {
    ...record,
    hits: record.hits + result.hits,
    misses: record.misses + result.misses,
    falseAlarms: record.falseAlarms + result.falseAlarms,
    cleared: record.cleared + result.cleared,
    done: [...record.done, id].slice(-200),
  };
  if (result.level) {
    const right = result.hits + result.cleared;
    const total = right + result.misses + result.falseAlarms;
    next.recent = [...(record.recent ?? []), { level: result.level, right, total }].slice(-RECENT_SETS);
  }
  if (result.kinds) {
    next.kinds = { ...record.kinds };
    for (const kind of CODE_KINDS) {
      const add = result.kinds[kind];
      if (!add) continue;
      const before = next.kinds[kind] ?? { seen: 0, caught: 0 };
      next.kinds[kind] = { seen: before.seen + add.seen, caught: before.caught + add.caught };
    }
  }
  return next;
}
