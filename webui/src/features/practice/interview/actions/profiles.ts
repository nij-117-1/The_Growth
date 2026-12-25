// src/features/practice/interview/actions/profiles.ts
/**
 * Server Actions for interview candidate profiles. The owner always comes from validateIdentity(),
 * never from the client. Each action returns { ok, data } or { ok: false, error } so the message
 * reaches the screen in production. validateIdentity() stays outside the try block, so its
 * sign-in redirect is not swallowed.
 */
"use server";

import { recordActivity } from "@/features/activity-log/lib/store";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import {
  appendProfileInterview,
  deleteProfile as dbDelete,
  insertProfileWithinLimit,
  listProfiles as dbList,
  updateProfile as dbUpdate,
} from "../lib/profile-db";
import {
  InterviewProfileInputSchema,
  InterviewSummarySchema,
  MAX_INTERVIEW_PROFILES,
  type InterviewProfile,
  type InterviewProfileInput,
  type InterviewSummary,
  type ProfileActionResult,
} from "../types/profile";

const SAVE_FAILED = "The profile could not be saved. Your other profiles are unchanged, so try again.";
const LOAD_FAILED = "Your profiles could not be loaded. Try again in a moment.";
const DELETE_FAILED = "The profile could not be deleted. Try again.";

function issuesText(issues: { message: string }[]): string {
  return issues.map((issue) => issue.message).join(". ");
}

export async function listInterviewProfilesAction(): Promise<ProfileActionResult<InterviewProfile[]>> {
  const identity = await validateIdentity();
  try {
    return { ok: true, data: await dbList(identity.username) };
  } catch (error) {
    console.error("[interview] listing profiles failed:", error);
    return { ok: false, error: LOAD_FAILED };
  }
}

/** Creates a profile when id is null, otherwise updates the owner's profile with that id. */
export async function saveInterviewProfileAction(
  id: string | null,
  input: InterviewProfileInput,
): Promise<ProfileActionResult<InterviewProfile>> {
  const identity = await validateIdentity();
  const parsed = InterviewProfileInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: issuesText(parsed.error.issues) };

  const now = new Date().toISOString();
  try {
    if (id) {
      const updated = await dbUpdate(id, identity.username, parsed.data, now);
      if (!updated) return { ok: false, error: "That profile no longer exists. Reload the page." };
      return { ok: true, data: updated };
    }

    const profile: InterviewProfile = {
      id: crypto.randomUUID(),
      owner: identity.username,
      ...parsed.data,
      createdAt: now,
      updatedAt: now,
    };
    const added = await insertProfileWithinLimit(profile, identity.username, MAX_INTERVIEW_PROFILES);
    if (!added.ok) {
      return { ok: false, error: `You can keep up to ${MAX_INTERVIEW_PROFILES} profiles. Delete one first.` };
    }
    return { ok: true, data: profile };
  } catch (error) {
    console.error("[interview] saving profile failed:", error);
    return { ok: false, error: SAVE_FAILED };
  }
}

/** Records a finished interview on one of the owner's profiles. Safe to call twice for the same interview. */
export async function recordInterviewAction(
  profileId: string,
  summary: InterviewSummary,
): Promise<ProfileActionResult<InterviewProfile>> {
  const identity = await validateIdentity();
  const parsed = InterviewSummarySchema.safeParse(summary);
  if (!parsed.success) return { ok: false, error: "The interview summary was not valid, so it was not saved." };
  try {
    const updated = await appendProfileInterview(profileId, identity.username, parsed.data);
    if (!updated) return { ok: false, error: "That profile no longer exists, so this interview was not saved." };
    await recordActivity(identity.username, [
      { key: `interview:${parsed.data.id}`, day: await getDeviceDay(), at: null, source: "practice", area: "life", proof: "session", label: "Mock interview" },
    ]);
    return { ok: true, data: updated };
  } catch (error) {
    console.error("[interview] recording interview failed:", error);
    return { ok: false, error: "This interview could not be saved to the profile. Your report is still on screen." };
  }
}

export async function deleteInterviewProfileAction(id: string): Promise<ProfileActionResult<null>> {
  const identity = await validateIdentity();
  try {
    const removed = await dbDelete(id, identity.username);
    if (!removed) return { ok: false, error: "That profile no longer exists. Reload the page." };
    return { ok: true, data: null };
  } catch (error) {
    console.error("[interview] deleting profile failed:", error);
    return { ok: false, error: DELETE_FAILED };
  }
}
