/** Server Actions for My progress. The owner comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { clearResults } from "./lib/store";

export async function clearResultsAction(): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    await clearResults(username);
    revalidatePath("/gym/progress");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
