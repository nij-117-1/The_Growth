// src/features/learning/what-to-do-now/lib/store.ts
/** Per-user storage for the What To Do Now form and last result. Server-only. */
import "server-only";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { WhatToDoNowDraft } from "../types";
import { toWhatToDoNowDraft } from "./normalise";

const NAMESPACE = "what-to-do-now";

export async function readWhatToDoNowDraft(username: string): Promise<WhatToDoNowDraft> {
  return toWhatToDoNowDraft(await readUserData<unknown>(username, NAMESPACE, null));
}

export async function writeWhatToDoNowDraft(username: string, draft: WhatToDoNowDraft): Promise<void> {
  await writeUserData(username, NAMESPACE, toWhatToDoNowDraft({ ...draft, savedAt: new Date().toISOString() }));
}
