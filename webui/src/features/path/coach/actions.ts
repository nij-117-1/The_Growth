/** Server Actions for Coach Circle. The acting user always comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import type { ActionResult } from "../types";
import { CoachError } from "./lib/rules";
import { coachService } from "./lib/store";
import { CommentTextSchema, IdSchema, InviteSchema, UsernameSchema, type InviteInput } from "./types";

async function act<S extends z.ZodType>(
  schema: S,
  input: unknown,
  run: (me: string, data: z.output<S>) => Promise<unknown>,
): Promise<ActionResult<null>> {
  const { username } = await validateIdentity();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check what you typed." };
  try {
    await run(username, parsed.data);
    revalidatePath("/path/coach", "layout");
    return { ok: true, data: null };
  } catch (error) {
    if (error instanceof CoachError) return { ok: false, error: error.message };
    console.error("[COACH]", error);
    return { ok: false, error: "Something went wrong. Reload the page and try again." };
  }
}

const Mine = z.object({ grantId: IdSchema });
const Theirs = z.object({ learner: UsernameSchema, grantId: IdSchema });
const Shared = z.object({ learner: UsernameSchema, pathId: IdSchema });

export async function inviteCoachAction(input: InviteInput) {
  return act(InviteSchema, input, (me, data) => coachService.invite(me, data));
}

export async function setShareScoresAction(grantId: string, shareScores: boolean) {
  return act(Mine.extend({ shareScores: z.boolean() }), { grantId, shareScores }, (me, d) =>
    coachService.setShareScores(me, d.grantId, d.shareScores),
  );
}

export async function endInvitationAction(grantId: string) {
  return act(Mine, { grantId }, (me, d) => coachService.endMine(me, d.grantId));
}

export async function removeInvitationAction(grantId: string) {
  return act(Mine, { grantId }, (me, d) => coachService.removeMine(me, d.grantId));
}

export async function deleteCommentAction(grantId: string, commentId: string) {
  return act(Mine.extend({ commentId: IdSchema }), { grantId, commentId }, (me, d) =>
    coachService.deleteComment(me, d.grantId, d.commentId),
  );
}

export async function acceptInvitationAction(learner: string, grantId: string) {
  return act(Theirs, { learner, grantId }, (me, d) => coachService.accept(me, d.learner, d.grantId));
}

export async function leaveInvitationAction(learner: string, grantId: string) {
  return act(Theirs, { learner, grantId }, (me, d) => coachService.leave(me, d.learner, d.grantId));
}

export async function addCommentAction(learner: string, pathId: string, text: string) {
  return act(Shared.extend({ text: CommentTextSchema }), { learner, pathId, text }, (me, d) =>
    coachService.comment(me, d.learner, d.pathId, d.text),
  );
}

export async function confirmCheckpointAction(learner: string, pathId: string, checkpointId: string, confirmed: boolean) {
  return act(
    Shared.extend({ checkpointId: IdSchema, confirmed: z.boolean() }),
    { learner, pathId, checkpointId, confirmed },
    (me, d) => coachService.confirm(me, d.learner, d.pathId, d.checkpointId, d.confirmed),
  );
}
