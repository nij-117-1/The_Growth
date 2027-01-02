"use server";

/**
 * Server Action: a Logic Games round has ended (solved, or given up). It writes one scored entry to the
 * activity log. The person's skill and subskill are checked on the server before anything is written.
 */
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { checkLogicWhere } from "../lib/place.server";
import { recordLogicRound, type RecordedRound } from "../lib/record.server";
import { LOGIC_GAMES } from "../lib/record";

const RoundSchema = z.object({
  game: z.enum(LOGIC_GAMES),
  roundId: z.string().regex(/^[\w-]{1,64}$/),
  solved: z.boolean(),
  hints: z.number().int().min(0).max(50),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  where: z
    .object({
      skillId: z.string().min(1).max(100),
      subskillId: z.string().min(1).max(100).nullable(),
    })
    .nullable(),
});

export type LogicRoundInput = z.infer<typeof RoundSchema>;

export async function recordLogicRoundAction(input: LogicRoundInput): Promise<ActionResult<RecordedRound>> {
  return safeAction(async () => {
    const parsed = RoundSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("That round could not be saved.");
    const { username } = await validateIdentity();
    const where = await checkLogicWhere(username, parsed.data.where);
    return recordLogicRound(username, { ...parsed.data, where });
  });
}
