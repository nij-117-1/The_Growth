import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const USER = "e2e281";
const SET_ID = "e2e281-revision-set";
const OTHER_USER_SET_ID = "e2e281-other-owner-set";
const SUBJECT_NAME = "Fake Quill Atlas";
const TITLE = "Quill Atlas planets";
const DUE_AT = "2026-12-01T00:00:00.000Z";

// The server keeps saved sets in DATA_DIR/memory-sets.json. The shared server uses this folder by default.
const DATA_FILE = path.join(process.env.E2E_DATA_DIR ?? "/tmp/opencode/e2e-data", "memory-sets.json");

interface SeedSet {
  id: string;
  owner: string;
  masterSubjectId?: string;
  title: string;
  topic: string;
  technique: string;
  technique_used?: string;
  explanation: string;
  memory_hooks: { concept: string; hook: string }[];
  retention_plan: { when: string; task: string }[];
  box: number;
  dueAt: string;
  timesReviewed: number;
  timesRemembered: number;
  lastReviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function fakeSet(overrides: Partial<SeedSet> = {}): SeedSet {
  const now = "2026-11-01T09:00:00.000Z";
  return {
    id: SET_ID,
    owner: USER,
    title: TITLE,
    topic: "Quill Atlas planets: Zorvax Nine, Pell Lake and Mirrin Ridge",
    technique: "Story method",
    technique_used: "Story method",
    explanation: "A short story links each planet name to a place you can picture.",
    memory_hooks: [
      { concept: "Zorvax Nine", hook: "A zorro wears a nine-pointed crown on the moon." },
      { concept: "Pell Lake", hook: "A pelican floats on a lake made of jelly." },
      { concept: "Mirrin Ridge", hook: "A mirror slides down a ridge of snow." },
    ],
    retention_plan: [
      { when: "Day 1", task: "Recall the three planets from memory, then check the hooks." },
      { when: "Week 1", task: "Tell the story aloud without looking." },
    ],
    box: 1,
    dueAt: DUE_AT,
    timesReviewed: 0,
    timesRemembered: 0,
    lastReviewedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

/** Replaces only this test's two fake sets in the file, keeping any other records. */
function seedSets(): void {
  let existing: SeedSet[] = [];
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as { sets?: SeedSet[] };
    existing = Array.isArray(parsed.sets) ? parsed.sets : [];
  } catch {
    existing = [];
  }
  const kept = existing.filter((item) => item.id !== SET_ID && item.id !== OTHER_USER_SET_ID);
  const sets = [...kept, fakeSet(), fakeSet({ id: OTHER_USER_SET_ID, owner: "e2e008", title: "Someone else's set" })];
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ sets }, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

/** Makes sure e2e281 has one master subject and that it is the active one, using the Learn page. */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  const choose = page.getByRole("button", { name: /^(Select and continue|Open dashboard)$/ });
  const addFirst = page.getByRole("button", { name: "Add your first subject", exact: true });
  const addHeader = page.getByRole("button", { name: "Add subject", exact: true });
  await expect(choose.or(addFirst).or(addHeader).first()).toBeVisible();
  if (await choose.count()) {
    // A subject already exists: open it as the active one.
    await choose.first().click();
    return;
  }
  await (await addFirst.count() ? addFirst : addHeader).first().click();
  await page.getByLabel("Name").fill(SUBJECT_NAME);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Add subject", exact: true }).click();
  await expect(page.getByRole("button", { name: "Select and continue" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Select and continue" }).first().click();
}

test.describe("/remember/memory-revision/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, USER);
    await ensureActiveSubject(page);
    seedSets();
  });

  test("a due set opens in test mode with the heading and the reveal button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-revision/${SET_ID}`);
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    await expect(page.getByText("Due for revision now")).toBeVisible();
    await expect(page.getByLabel(/Write what you remember/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Show facts and hooks" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What you are remembering" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a typed recall is checked on reveal and the uncovered items are ticked as missed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-revision/${SET_ID}`);
    await page.getByLabel(/Write what you remember/).fill("Zorvax Nine and Pell Lake, I think");
    await page.getByRole("button", { name: "Check and show facts and hooks" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Your recall covered 2 of 3 items." })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Mirrin Ridge" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Zorvax Nine" })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Pell Lake" })).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("revealing the set shows the topic, hooks and retention plan", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-revision/${SET_ID}`);
    await page.getByRole("button", { name: "Show facts and hooks" }).click();
    await expect(page.getByRole("heading", { name: "What you are remembering" })).toBeVisible();
    await expect(page.getByText("Quill Atlas planets: Zorvax Nine, Pell Lake and Mirrin Ridge")).toBeVisible();
    await expect(page.getByText("A pelican floats on a lake made of jelly.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Retention plan" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide and test myself again" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the four grade buttons show their next gap and a grade saves a review", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-revision/${SET_ID}`);
    await page.getByRole("button", { name: "Show facts and hooks" }).click();
    for (const label of ["Again", "Hard", "Good", "Easy"]) {
      await expect(page.getByRole("button", { name: new RegExp(`^${label}, next review`) })).toBeVisible();
    }
    await page.getByRole("button", { name: /^Good, next review/ }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Recorded\. Next revision in/ })).toBeVisible();
    await expect(page.getByText("Remembered 1 of 1 reviews")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the missed-items checkboxes list each hook concept before grading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-revision/${SET_ID}`);
    await page.getByRole("button", { name: "Show facts and hooks" }).click();
    await expect(page.getByText("Missed any? Tick them (optional)")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Pell Lake" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Pell Lake" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("editing the title saves, and an empty title blocks saving", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-revision/${SET_ID}`);
    await page.getByRole("button", { name: "Edit set" }).click();
    const titleInput = page.getByLabel("Title");
    await titleInput.fill("");
    await expect(page.getByText("Add a title before saving.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save changes" })).toBeDisabled();
    await titleInput.fill("Quill Atlas moons");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved.")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Quill Atlas moons" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("delete asks for a second tap and Cancel keeps the set", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-revision/${SET_ID}`);
    await page.getByRole("button", { name: "Delete set" }).click();
    await expect(page.getByRole("button", { name: `Tap again to delete “${TITLE}”` })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("button", { name: "Delete set" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown id and another user's set both show Set not found", async ({ page }) => {
    const problems = watchPage(page);
    for (const id of ["e2e281-missing-set", OTHER_USER_SET_ID]) {
      await page.goto(`/remember/memory-revision/${id}`);
      await expect(page.getByText("Set not found")).toBeVisible();
      await expect(page.getByRole("link", { name: "All saved sets" })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });
});
