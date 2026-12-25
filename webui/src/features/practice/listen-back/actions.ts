"use server";

import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { logDone } from "../communication/log";
import { TALKS } from "./talks";

export async function recordListenAction(talkId: string): Promise<void> {
  const { username } = await validateIdentity();
  const id = z.enum(TALKS.map((talk) => talk.id)).parse(talkId);
  await logDone(username, `practice:listen:${id}:${dateKey(new Date())}`, { source: "practice", area: "people", proof: "self", label: "Listen and play back" });
}
