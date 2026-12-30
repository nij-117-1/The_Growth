/** Pure helpers for what the player learns: how well they call their own moves, and the next drill. */
import type { BattleArchiveEntry, BattleCall, BattleRoundRecord } from "../types";

export const CALL_LABELS: Record<BattleCall, string> = { low: "Shaky", even: "Even odds", high: "Strong" };
const CALL_RANK: Record<BattleCall, number> = { low: 0, even: 1, high: 2 };

/** The band a judged score falls in, on the same scale as the player's call. */
export function scoreBand(score: number): BattleCall {
  if (score >= 0.7) return "high";
  return score >= 0.4 ? "even" : "low";
}

/** "over": the player expected more than the judge gave. "under": the move did better than expected. */
export function compareCall(call: BattleCall, score: number): "match" | "over" | "under" {
  const gap = CALL_RANK[call] - CALL_RANK[scoreBand(score)];
  if (gap === 0) return "match";
  return gap > 0 ? "over" : "under";
}

/** One sentence about the player's calls, or null when no round had a call. */
export function callSummary(rounds: Pick<BattleRoundRecord, "call" | "score">[]): string | null {
  const results = rounds.flatMap((item) => (item.call ? [compareCall(item.call, item.score)] : []));
  if (results.length === 0) return null;
  const count = (kind: string) => results.filter((result) => result === kind).length;
  const over = count("over");
  const under = count("under");
  const lean =
    over > under ? " You tend to rate your moves too high." : under > over ? " You tend to underrate your moves." : "";
  return `You called ${count("match")} of ${results.length} ${results.length === 1 ? "move" : "moves"} correctly.${lean}`;
}

/** The first "###" title under "## Practise next" in a review, or an empty string. */
export function drillFromDebrief(markdown: string): string {
  const section = markdown.split(/^## Practise next\s*$/m)[1] ?? "";
  return /^### (.+)$/m.exec(section.split(/^## /m)[0])?.[1].trim() ?? "";
}

/** The most recent drill from a finished battle. The list is newest first. */
export function latestDrill(entries: Pick<BattleArchiveEntry, "drill">[]): string {
  return entries.find((entry) => entry.drill)?.drill ?? "";
}
