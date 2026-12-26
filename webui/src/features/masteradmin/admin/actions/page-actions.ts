"use server";

import { dataPath } from "@/lib/data-dir";
import { revalidatePath } from "next/cache";
import { promises as fs } from "fs";
import path from "path";
import { Page } from "@/features/pages/types/page";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { recordAudit } from "@/features/auth/lib/audit";
import { readPages, writePages } from "@/lib/db/pages-db";
import { pages as defaultPages } from "@/features/pages/data/pages";

/** Records which default page hrefs have already been offered to the stored list. */
const SEED_MARKER = dataPath("pages-seeded.json");

async function readSeededHrefs(): Promise<Set<string> | null> {
  try {
    const parsed = JSON.parse(await fs.readFile(SEED_MARKER, "utf8")) as unknown;
    return Array.isArray(parsed) ? new Set(parsed.filter((h): h is string => typeof h === "string")) : null;
  } catch {
    return null;
  }
}

async function writeSeededHrefs(hrefs: string[]): Promise<void> {
  await fs.mkdir(path.dirname(SEED_MARKER), { recursive: true });
  await fs.writeFile(SEED_MARKER, JSON.stringify(hrefs, null, 2), "utf8");
}

const PageSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  // Only site paths and web links: a "javascript:" URL here would run in every user's browser.
  href: z.string().regex(/^(\/(?!\/)|https?:\/\/)\S*$/i, "Use a path starting with / or a full http(s) URL"),
  category: z.string().min(1, "Category is required"),
  tags: z.array(z.string()).min(1, "At least one tag is required"),
});

export type PageFormData = z.infer<typeof PageSchema>;

/**
 * Seeds an empty store with the defaults. For an existing store, adds any default
 * page whose href has not been offered before, so new subapps reach the dashboard.
 * A page the admin deleted stays deleted, because its href is already recorded.
 */
async function seedDb() {
  try {
    const current = await readPages();
    if (!current || current.length === 0) {
      await writePages(defaultPages);
      await writeSeededHrefs(defaultPages.map((page) => page.href));
      return;
    }

    const offered = (await readSeededHrefs()) ?? new Set<string>();
    const present = new Set(current.map((page) => page.href));
    const missing = defaultPages.filter((page) => !offered.has(page.href) && !present.has(page.href));

    if (missing.length > 0) {
      await writePages([...current, ...missing]);
    }
    await writeSeededHrefs([...new Set([...offered, ...defaultPages.map((page) => page.href)])]);
  } catch (error) {
    console.error("Seeding error:", error);
  }
}

export async function getPages(): Promise<Page[]> {
  // seedDb() writes to the store, so only a signed-in user may reach it. Outside the try: the guard may redirect.
  await validateIdentity();
  try {
    await seedDb();
    const pages = await readPages();
    return pages || [];
  } catch (error) {
    console.error("Error reading pages:", error);
    return [];
  }
}

const DENIED = { success: false, error: "Admin access is required." };

/** Server Actions are callable directly, so each change checks the caller itself. */
async function adminName(): Promise<string | null> {
  const identity = await validateIdentity();
  return hasAdminRole(identity.groups) ? identity.username : null;
}

export async function createPage(data: PageFormData): Promise<{ success: boolean; error?: string }> {
  const actor = await adminName();
  if (!actor) return DENIED;
  try {
    const validated = PageSchema.parse(data);
    const pages = await readPages();
    
    const newPage: Page = {
      ...validated,
      id: crypto.randomUUID(),
    };
    
    await writePages([newPage, ...pages]);
    await recordAudit({ actor, action: "Added page", target: newPage.title });
    revalidatePath("/dashboard");
    revalidatePath("/admin/pages");
    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    return { success: false, error: "Failed to create page" };
  }
}

export async function updatePage(data: PageFormData): Promise<{ success: boolean; error?: string }> {
  const actor = await adminName();
  if (!actor) return DENIED;
  try {
    const validated = PageSchema.parse(data);
    if (!validated.id) throw new Error("ID required for update");
    
    const pages = await readPages();
    const index = pages.findIndex((p) => p.id === validated.id);
    
    if (index === -1) {
      return { success: false, error: "Page not found" };
    }
    
    pages[index] = { ...validated } as Page;
    await writePages(pages);
    await recordAudit({ actor, action: "Edited page", target: validated.title });
    
    revalidatePath("/dashboard");
    revalidatePath("/admin/pages");
    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    return { success: false, error: "Failed to update page" };
  }
}

export async function deletePage(id: string): Promise<{ success: boolean; error?: string }> {
  const actor = await adminName();
  if (!actor) return DENIED;
  try {
    const pages = await readPages();
    const removed = pages.find((p) => p.id === id);
    if (!removed) return { success: false, error: "Page not found" };
    await writePages(pages.filter((p) => p.id !== id));
    await recordAudit({ actor, action: "Deleted page", target: removed.title });
    
    revalidatePath("/dashboard");
    revalidatePath("/admin/pages");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete page" };
  }
}