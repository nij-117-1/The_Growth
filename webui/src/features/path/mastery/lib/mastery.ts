/** Pure rules for Mastery: what to examine, how a verdict moves a topic, and source checks. */
import { daysBetween } from "../../../tools/tasks/lib/dates";
import { MAX_LEVEL, type Field, type MasteryDoc, type Miss, type Source, type Topic, type Verdict } from "../types";

/** Days before an earned level should be proven again, by level. */
const RECHECK_DAYS = [7, 14, 30, 60, 90];

export function normalizeDoc(stored: unknown): MasteryDoc {
  const raw = (stored ?? {}) as Partial<MasteryDoc>;
  const fields = (Array.isArray(raw.fields) ? raw.fields : [])
    .filter((field): field is Field => typeof field?.id === "string" && typeof field.name === "string")
    .map((field) => ({
      ...field,
      topics: Array.isArray(field.topics) ? field.topics : [],
      sources: Array.isArray(field.sources) ? field.sources : [],
      misses: Array.isArray(field.misses) ? field.misses : [],
      exam: field.exam ?? null,
      last: field.last ?? null,
      room: field.room ?? null,
      report: field.report ?? null,
    }));
  const activeId = fields.some((field) => field.id === raw.activeId) ? (raw.activeId as string) : (fields[0]?.id ?? "");
  return { activeId, fields };
}

export function isDue(topic: Topic, today: string): boolean {
  if (topic.level < 1 || !topic.lastPassed) return false;
  return daysBetween(topic.lastPassed, today) >= RECHECK_DAYS[Math.min(topic.level, MAX_LEVEL) - 1];
}

/** What the next exam on this topic tests. A due or fully earned topic is rechecked at its own level. */
export function examLevel(topic: Topic, today: string): { level: number; recheck: boolean } {
  if (isDue(topic, today) || topic.level >= MAX_LEVEL) return { level: Math.max(topic.level, 1), recheck: topic.level > 0 };
  return { level: topic.level + 1, recheck: false };
}

/**
 * The weakest spot first: a confident mistake, then any open mistake, then a due check, then a
 * second pass that is waiting, then the lowest level. Topics already examined today wait.
 */
export function pickTopic(topics: readonly Topic[], misses: readonly Miss[], today: string): Topic | null {
  const open = misses.filter((miss) => !miss.fixedDay);
  const rank = (topic: Topic) => {
    if (open.some((miss) => miss.topicId === topic.id && miss.sure)) return 0;
    if (open.some((miss) => miss.topicId === topic.id)) return 1;
    if (isDue(topic, today)) return 2;
    if (topic.pendingDay && topic.pendingDay < today) return 3;
    return topic.level >= MAX_LEVEL ? 5 : 4;
  };
  const fresh = topics.filter((topic) => topic.lastExamined !== today);
  const pool = fresh.length ? fresh : [...topics];
  return pool.sort((a, b) => rank(a) - rank(b) || a.level - b.level)[0] ?? null;
}

/**
 * A level is earned by passing on two different days. A failed recheck drops one level; a failed
 * climb only clears the waiting pass. "Partly there" changes nothing.
 */
export function applyVerdict(topic: Topic, verdict: Verdict, recheck: boolean, today: string): { topic: Topic; note: string } {
  const next: Topic = { ...topic, lastExamined: today };
  if (verdict === "partial") return { topic: next, note: "Your level is unchanged. Try this one again." };
  if (recheck) {
    if (verdict === "pass") return { topic: { ...next, lastPassed: today }, note: "Still solid. Your level holds." };
    return { topic: { ...next, level: Math.max(0, topic.level - 1), pendingDay: null }, note: "This level slipped. Earn it back when you are ready." };
  }
  if (verdict === "fail") return { topic: { ...next, pendingDay: null }, note: "Not earned yet. The misses are in your mistake book." };
  if (topic.pendingDay && topic.pendingDay < today) {
    return { topic: { ...next, level: Math.min(MAX_LEVEL, topic.level + 1), pendingDay: null, lastPassed: today }, note: "Level earned." };
  }
  return { topic: { ...next, pendingDay: topic.pendingDay ?? today }, note: "First pass. Pass again on a later day to earn the level." };
}

const flat = (text: string) => text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();

/** The source that really contains the quote. Short fragments prove nothing, so they never match. */
export function findQuote(sources: readonly Source[], quote: string): { title: string; quote: string } | null {
  const needle = flat(quote).replace(/^["']+|["'.]+$/g, "");
  if (needle.length < 20) return null;
  const source = sources.find((item) => flat(item.text).includes(needle));
  return source ? { title: source.title, quote: quote.trim() } : null;
}

const words = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []);

/** The source text sent with a question: the most related sources first, within a size budget. */
export function sourcesText(sources: readonly Source[], topic: string, budget = 20000): string {
  const wanted = words(topic);
  const score = (source: Source) => {
    const found = words(`${source.title} ${source.text}`);
    return [...wanted].filter((word) => found.has(word)).length;
  };
  return [...sources]
    .sort((a, b) => score(b) - score(a))
    .map((source) => `### ${source.title}\n${source.text}`)
    .join("\n\n")
    .slice(0, budget);
}
