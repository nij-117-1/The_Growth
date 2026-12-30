/** Server Actions for Signal Desk. The browser gets the texts and a sealed seed, never the key. */
"use server";

import { randomInt, randomUUID } from "node:crypto";
import { z } from "zod";
import { decryptSecret, encryptSecret } from "@/features/ai/lib/crypto";
import { logPractice } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { recordSession } from "../progress/lib/store";
import { buildSet, score, setDetail, SET_SIZE, type Score, type Signal, type SignalRecord } from "./lib/signals";
import { addSignalSet } from "./lib/store";

const level = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const sealedSet = z.object({ owner: z.string(), id: z.string(), seed: z.number().int(), level });

export interface SetView {
  token: string;
  texts: string[];
}

export async function newSetAction(input: { level: number }): Promise<ActionResult<SetView>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const chosen = level.parse(input.level);
    const seed = randomInt(2 ** 31);
    return {
      token: encryptSecret(JSON.stringify({ owner: username, id: randomUUID(), seed, level: chosen })),
      texts: buildSet(seed, chosen).map((signal) => signal.text),
    };
  });
}

export interface SetResult {
  signals: Signal[];
  score: Score;
  record: SignalRecord;
}

const submitted = z.object({ token: z.string().min(1).max(2000), flagged: z.array(z.boolean()).length(SET_SIZE) });

export async function markSetAction(input: z.input<typeof submitted>): Promise<ActionResult<SetResult>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const { token, flagged } = submitted.parse(input);
    let data: z.output<typeof sealedSet>;
    try {
      data = sealedSet.parse(JSON.parse(decryptSecret(token)));
    } catch {
      throw new UserFacingError("This set can no longer be checked. Start a new set.");
    }
    if (data.owner !== username) throw new UserFacingError("This set belongs to another account. Start a new set.");

    const signals = buildSet(data.seed, data.level);
    const result = score(signals, flagged);
    const { record, counted } = await addSignalSet(username, data.id, { ...result, ...setDetail(signals, flagged, data.level) });
    if (counted) {
      const correct = result.hits + result.cleared;
      // History is secondary: if it fails, the saved record still counts.
      try {
        await logPractice(username, { kind: "think", activity: "signals", correct, total: SET_SIZE, ms: null });
        await recordSession(username, {
          key: `gym:signals:${data.id}`,
          result: { area: "think", activity: "Signal Desk", correct, total: SET_SIZE },
          log: { area: "mind", label: "Signal Desk", proof: "measured", correct, total: SET_SIZE },
        });
      } catch (error) {
        console.error("signals: could not write the practice history", error);
      }
    }
    return { signals, score: result, record };
  });
}
