"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { recordAudit } from "@/features/auth/lib/audit";
import { writeAnnouncement } from "./store";

const MAX_LENGTH = 2000;

/** Admin only. Empty text removes the announcement. */
export async function saveAnnouncement(markdown: string): Promise<{ success: true } | { success: false; error: string }> {
  const identity = await validateIdentity();
  if (!hasAdminRole(identity.groups)) return { success: false, error: "Admin access is required." };
  const text = markdown.trim();
  if (text.length > MAX_LENGTH) return { success: false, error: `Keep it under ${MAX_LENGTH} characters.` };
  try {
    await writeAnnouncement({ markdown: text, updatedAt: new Date().toISOString(), updatedBy: identity.username });
  } catch (error) {
    console.error("[ANNOUNCEMENT] Save failed:", error);
    return { success: false, error: "Could not save the announcement. Try again." };
  }
  await recordAudit({ actor: identity.username, action: text ? "Published an announcement" : "Removed the announcement" });
  revalidatePath("/dashboard");
  revalidatePath("/admin/settings");
  return { success: true };
}
