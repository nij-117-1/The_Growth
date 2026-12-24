// src/features/practice/debate/lib/record.ts
/**
 * Server-only summary of a user's judged debates, read from their saved debate sessions.
 * Owner comes from the caller (the action validates identity first).
 */
import "server-only";
import { z } from "zod";
import { readAllSessionData } from "@/features/sessions/lib/session-repo";
import { DEBATE_TOOL_ID, PAST_KEY, SESSION_KEY } from "./constants";
import {
  JudgeResponseSchema,
  PastVerdictSchema,
  userSides,
  type DebateRecord, type DebateRecordEntry,
} from "../types";

const MAX_LISTED = 10;

const savedSession = z.object({
  topic: z.string(),
  userSide: z.enum(userSides).optional(),
  verdict: JudgeResponseSchema.nullable().optional(),
});

function readJson(raw: string | undefined): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function getDebateRecord(username: string): Promise<DebateRecord> {
  const rows = await readAllSessionData(username, DEBATE_TOOL_ID);
  const entries: DebateRecordEntry[] = [];

  for (const row of rows) {
    const current = savedSession.safeParse(readJson(row.data[SESSION_KEY]));
    if (current.success && current.data.verdict) {
      const { topic, userSide, verdict } = current.data;
      entries.push({
        sessionId: row.id,
        name: row.name,
        topic,
        userSide,
        updatedAt: row.updatedAt,
        winner: verdict.winner,
        proScore: verdict.pro_score,
        conScore: verdict.con_score,
      });
    }

    const past = z.array(PastVerdictSchema).safeParse(readJson(row.data[PAST_KEY]));
    for (const item of past.success ? past.data : []) {
      entries.push({
        sessionId: row.id,
        name: row.name,
        topic: item.topic,
        userSide: item.userSide,
        updatedAt: item.at,
        winner: item.winner,
        proScore: item.pro_score,
        conScore: item.con_score,
      });
    }
  }

  entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const totals = { judged: entries.length, proWins: 0, conWins: 0, ties: 0, won: 0, lost: 0 };
  for (const entry of entries) {
    if (entry.winner === "pro") totals.proWins += 1;
    else if (entry.winner === "con") totals.conWins += 1;
    else totals.ties += 1;
    if (entry.winner !== "tie" && entry.userSide && entry.userSide !== "both") {
      if (entry.winner === entry.userSide) totals.won += 1;
      else totals.lost += 1;
    }
  }

  return { entries: entries.slice(0, MAX_LISTED), totals };
}
