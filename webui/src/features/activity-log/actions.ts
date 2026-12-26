/** The only Server Actions here save the Quest choices. The client cannot add log entries. */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { writeQuestSettings } from "./lib/store";
import { ACTIVITY_VIEWS } from "./types";

async function save(change: { system: boolean } | { ui: boolean }) {
  const { username } = await validateIdentity();
  await writeQuestSettings(username, change);
  // The look is applied by the signed-in layout, so every page under it must refresh.
  revalidatePath("/", "layout");
}

export async function setActivityViewAction(formData: FormData): Promise<void> {
  const view = ACTIVITY_VIEWS.find((item) => item === formData.get("view"));
  if (view) await save({ system: view === "quest" });
}

export async function setQuestSettingAction(key: "system" | "ui", on: boolean): Promise<void> {
  if ((key !== "system" && key !== "ui") || typeof on !== "boolean") return;
  await save(key === "system" ? { system: on } : { ui: on });
}
