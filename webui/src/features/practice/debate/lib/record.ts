// src/features/practice/debate/lib/record.ts
/**
 * Server-only summary of a user's judged debates, read from their saved debate sessions.
 * Owner comes from the caller (the action validates identity first).
 */
import "server-only";
import { z } from "zod";
import { readAllSessionData } from "@/features/sessions/lib/session-repo";
import { DEBATE_TOOL_ID, SESSION_KEY } from "./constants";
import { JudgeResponseSchema, type DebateRecord, type DebateRecordEntry } from "../types";

const MAX_LISTED = 10;

const savedSession = z.object({
  topic: z.string(),
  verdict: JudgeResponseSchema.nullable().optional(),
});

export async function getDebateRecord(username: string): Promise<DebateRecord> {
  const rows = await readAllSessionData(username, DEBATE_TOOL_ID);
  const entries: DebateRecordEntry[] = [];

  for (const row of rows) {
    const raw = row.data[SESSION_KEY];
    if (!raw) continue;
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      continue;
    }
    const parsed = savedSession.safeParse(json);
    if (!parsed.success || !parsed.data.verdict) continue;

    const verdict = parsed.data.verdict;
    entries.push({
      sessionId: row.id,
      name: row.name,
      topic: parsed.data.topic,
      updatedAt: row.updatedAt,
      winner: verdict.winner,
      proScore: verdict.pro_score,
      conScore: verdict.con_score,
    });
  }

  entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const totals = { judged: entries.length, proWins: 0, conWins: 0, ties: 0 };
  for (const entry of entries) {
    if (entry.winner === "pro") totals.proWins += 1;
    else if (entry.winner === "con") totals.conWins += 1;
    else totals.ties += 1;
  }

  return { entries: entries.slice(0, MAX_LISTED), totals };
}
