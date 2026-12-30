/** Derived progress for one coach invitation. Reads stored records only; nothing new is saved. */
import type { CareerPath } from "../../types";
import type { Grant } from "../types";
import { isConfirmed } from "./rules";

const WEEK = 7 * 24 * 3_600_000;

export interface CoachProgress {
  /** Checkpoints on the path now. */
  total: number;
  /** Checkpoints the coach has confirmed (only counted while the wording is unchanged). */
  confirmed: number;
  /** Comments written in the last seven days. */
  newComments: number;
  /** ISO time of the newest comment, or null. */
  lastComment: string | null;
}

export function coachProgress(grant: Grant, path: CareerPath | undefined, now: string): CoachProgress {
  const points = path?.stages.flatMap((stage) => stage.checkpoints) ?? [];
  const at = Date.parse(now);
  const times = grant.comments.map((comment) => comment.at).filter((time) => !Number.isNaN(Date.parse(time)));
  const newest = times.reduce<string | null>((latest, time) => (latest === null || Date.parse(time) > Date.parse(latest) ? time : latest), null);
  return {
    total: points.length,
    confirmed: points.filter((point) => isConfirmed(grant, point)).length,
    newComments: times.filter((time) => at - Date.parse(time) < WEEK).length,
    lastComment: newest,
  };
}
