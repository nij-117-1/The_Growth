"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { MAX_OWN, allIds, isComplete, type TripState } from "./list";

const NAMESPACE = "trip-checklist";
const empty = (): TripState => ({ id: "first", ticked: [], own: [] });
const change = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tick"), item: z.string().max(64), on: z.boolean() }),
  z.object({ type: z.literal("add"), label: z.string().trim().min(1).max(120) }),
  z.object({ type: z.literal("remove"), item: z.string().max(64) }),
  z.object({ type: z.literal("reset") }),
]);
export type TripChange = z.infer<typeof change>;

export async function readTripAction(): Promise<TripState> {
  const { username } = await validateIdentity();
  return readUserData<TripState>(username, NAMESPACE, empty());
}

export async function changeTripAction(input: TripChange): Promise<{ ok: true; data: TripState } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const parsed = change.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Write 1 to 120 characters." };
  const c = parsed.data;
  try {
    const next = await updateUserData<TripState>(username, NAMESPACE, empty(), (state) => {
      if (c.type === "reset") return { id: randomUUID(), ticked: [], own: state.own };
      if (c.type === "add") return state.own.length >= MAX_OWN ? state : { ...state, own: [...state.own, { id: randomUUID(), label: c.label }] };
      if (c.type === "remove") return { ...state, own: state.own.filter((i) => i.id !== c.item), ticked: state.ticked.filter((id) => id !== c.item) };
      if (!allIds(state).includes(c.item)) return state;
      const rest = state.ticked.filter((id) => id !== c.item);
      return { ...state, ticked: c.on ? [...rest, c.item] : rest };
    });
    const key = `tools:trip:${next.id}`;
    // A reset keeps the finished trip in the log; unticking takes it back.
    if (c.type !== "reset") {
      if (isComplete(next)) {
        const now = new Date();
        await recordActivity(username, [{ key, day: dateKey(now), at: now.toISOString(), source: "tools", area: "life", proof: "self", label: "Trip checklist completed" }]);
      } else await removeActivity(username, [key]);
    }
    return { ok: true, data: next };
  } catch (error) {
    console.error("[trip-checklist] could not save:", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}
