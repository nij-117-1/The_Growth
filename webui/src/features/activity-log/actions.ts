/** The only Server Action here saves the view choice. The client cannot add log entries. */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { writeActivityView } from "./lib/store";
import { ACTIVITY_VIEWS } from "./types";

export async function setActivityViewAction(formData: FormData): Promise<void> {
  const view = ACTIVITY_VIEWS.find((item) => item === formData.get("view"));
  if (!view) return;
  const { username } = await validateIdentity();
  await writeActivityView(username, view);
  revalidatePath("/growth/log");
}
