/**
 * Coach Circle operations. `me` must come from validateIdentity(). Storage is passed in, so the
 * authorisation rules can be tested without a server.
 */
import type { CareerPath, PathDoc, ScoreDoc } from "../../types";
import { COACH_LIMITS, type CoachDoc, type InviteInput, type SharedView } from "../types";
import {
  CoachError,
  NO_ACCESS,
  activeGrant,
  addComment,
  addInvite,
  changeGrant,
  invitationFor,
  isOpen,
  setConfirmed,
  sharedView,
} from "./rules";

export interface CoachIo {
  readCoach(username: string): Promise<CoachDoc>;
  /** Read, change and write under one lock. If `change` throws, nothing is written. */
  updateCoach(username: string, change: (doc: CoachDoc) => CoachDoc): Promise<unknown>;
  readPaths(username: string): Promise<PathDoc>;
  readScores(username: string): Promise<ScoreDoc>;
  id(): string;
  now(): string;
}

export interface CoachingItem {
  learner: string;
  grantId: string;
  pathId: string;
  status: "pending" | "active";
  /** null until accepted: nothing about the path is shown before that. */
  goal: string | null;
}

export function createCoachService(io: CoachIo) {
  const findPath = async (username: string, pathId: string): Promise<CareerPath | undefined> =>
    (await io.readPaths(username)).paths.find((path) => path.id === pathId);

  const forget = (coach: string, learner: string, grantId: string) =>
    io.updateCoach(coach, (doc) => ({
      ...doc,
      incoming: doc.incoming.filter((item) => !(item.learner === learner && item.grantId === grantId)),
    }));

  /**
   * Changes the learner's record as their coach. The first read stops a stranger from creating
   * files; the check inside the lock is the one that counts, so an ended grant cannot be written to.
   */
  async function asCoach(me: string, learner: string, pathId: string, change: Parameters<typeof changeGrant>[2]) {
    if (!activeGrant(await io.readCoach(learner), me, pathId)) throw new CoachError(NO_ACCESS);
    await io.updateCoach(learner, (doc) => {
      const grant = activeGrant(doc, me, pathId);
      if (!grant) throw new CoachError(NO_ACCESS);
      return changeGrant(doc, grant.id, change);
    });
  }

  return {
    /** Never looks the coach up, so the answer is the same whether or not the username exists. */
    async invite(me: string, input: InviteInput) {
      const { coach, pathId, shareScores } = input;
      if (coach.toLowerCase() === me.toLowerCase()) throw new CoachError("You cannot invite yourself.");
      if (!(await findPath(me, pathId))) throw new CoachError("This path no longer exists. Reload the page.");
      const id = io.id();
      const now = io.now();
      let open: string[] = [];
      await io.updateCoach(me, (doc) => {
        const next = addInvite(doc, { id, coach, pathId, shareScores }, now);
        open = next.grants.filter((grant) => grant.coach === coach && isOpen(grant, now)).map((grant) => grant.id);
        return next;
      });
      await io.updateCoach(coach, (doc) => {
        // Old pointers from the same learner are dropped. A full list is left as it is.
        const others = doc.incoming.filter((item) => item.learner !== me || open.includes(item.grantId));
        if (others.length >= COACH_LIMITS.incoming) return { ...doc, incoming: others };
        return { ...doc, incoming: [...others, { learner: me, grantId: id }] };
      });
    },

    async setShareScores(me: string, grantId: string, shareScores: boolean) {
      await io.updateCoach(me, (doc) => changeGrant(doc, grantId, (grant) => ({ ...grant, shareScores })));
    },

    /** Learner ends or cancels. Comments stay with the learner. */
    async endMine(me: string, grantId: string) {
      let coach = "";
      await io.updateCoach(me, (doc) =>
        changeGrant(doc, grantId, (grant) => {
          coach = grant.coach;
          return { ...grant, status: "ended" };
        }),
      );
      if (coach) await forget(coach, me, grantId);
    },

    /** Deletes an ended or expired invitation, with its comments. */
    async removeMine(me: string, grantId: string) {
      const now = io.now();
      await io.updateCoach(me, (doc) => ({
        ...doc,
        grants: doc.grants.filter((grant) => grant.id !== grantId || isOpen(grant, now)),
      }));
    },

    async deleteComment(me: string, grantId: string, commentId: string) {
      await io.updateCoach(me, (doc) =>
        changeGrant(doc, grantId, (grant) => ({ ...grant, comments: grant.comments.filter((item) => item.id !== commentId) })),
      );
    },

    /** Invitations addressed to `me`, each one checked against the learner's own record. */
    async coaching(me: string): Promise<CoachingItem[]> {
      const items = await Promise.all(
        (await io.readCoach(me)).incoming.map(async ({ learner, grantId }): Promise<CoachingItem[]> => {
          try {
            const grant = invitationFor(await io.readCoach(learner), me, grantId, io.now());
            if (!grant || grant.status === "ended") return [];
            const base = { learner, grantId, pathId: grant.pathId };
            if (grant.status === "pending") return [{ ...base, status: "pending", goal: null }];
            const path = await findPath(learner, grant.pathId);
            return path ? [{ ...base, status: "active", goal: path.goal }] : [];
          } catch {
            return []; // One unreadable record must not hide the others.
          }
        }),
      );
      return items.flat();
    },

    async accept(me: string, learner: string, grantId: string) {
      const gone = () => new CoachError("This invitation is no longer open.");
      const now = io.now();
      if (!invitationFor(await io.readCoach(learner), me, grantId, now)) throw gone();
      await io.updateCoach(learner, (doc) => {
        if (!invitationFor(doc, me, grantId, now)) throw gone();
        return changeGrant(doc, grantId, (grant) => ({ ...grant, status: "active" }));
      });
    },

    /** Coach declines or stops. */
    async leave(me: string, learner: string, grantId: string) {
      const now = io.now();
      if (invitationFor(await io.readCoach(learner), me, grantId, now)) {
        await io.updateCoach(learner, (doc) =>
          invitationFor(doc, me, grantId, now) ? changeGrant(doc, grantId, (grant) => ({ ...grant, status: "ended" })) : doc,
        );
      }
      await forget(me, learner, grantId);
    },

    /** null when `me` has no accepted grant for this path, whatever the reason. */
    async view(me: string, learner: string, pathId: string): Promise<SharedView | null> {
      const grant = activeGrant(await io.readCoach(learner), me, pathId);
      if (!grant) return null;
      const path = await findPath(learner, pathId);
      if (!path) return null;
      return sharedView(learner, grant, path, grant.shareScores ? await io.readScores(learner) : null);
    },

    async comment(me: string, learner: string, pathId: string, text: string) {
      const comment = { id: io.id(), text, at: io.now() };
      await asCoach(me, learner, pathId, (grant) => addComment(grant, comment));
    },

    async confirm(me: string, learner: string, pathId: string, checkpointId: string, confirmed: boolean) {
      // Read only after the access check, so a stranger learns nothing from the error.
      if (!activeGrant(await io.readCoach(learner), me, pathId)) throw new CoachError(NO_ACCESS);
      const path = await findPath(learner, pathId);
      if (!path) throw new CoachError(NO_ACCESS);
      await asCoach(me, learner, pathId, (grant) => setConfirmed(grant, path, checkpointId, confirmed, io.now()));
    },
  };
}
