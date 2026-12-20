// src/features/practice/battleground/lib/archive.ts
/** Pure helpers for finished battles: the average score and the saved history entry. */
import type { BattleArchiveEntry, BattleRoundRecord, BattlegroundSession } from "../types";

/** Most finished battles kept on this device. The oldest are dropped first. */
export const MAX_ARCHIVE = 50;

/** Average of the round scores as a whole percentage, or null before any round. */
export function averageScorePercent(rounds: Pick<BattleRoundRecord, "score">[]): number | null {
  if (rounds.length === 0) return null;
  const total = rounds.reduce((sum, item) => sum + item.score, 0);
  return Math.round((total / rounds.length) * 100);
}

/** Builds the history entry for a battle that has ended. Call it from a handler, not during render. */
export function archiveEntry(
  session: BattlegroundSession,
  rounds: BattleRoundRecord[],
  outcome: string,
): BattleArchiveEntry {
  return {
    id: session.id,
    domain: session.context.domain,
    difficulty: session.context.difficulty,
    combatStyle: session.combatStyle,
    roundsPlayed: rounds.length,
    averageScore: averageScorePercent(rounds),
    outcome,
    endedAt: new Date().toISOString(),
  };
}
