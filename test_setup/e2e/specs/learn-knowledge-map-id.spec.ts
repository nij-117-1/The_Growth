import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Creates a fake map from the list page and waits until its editor (/learn/knowledge-map/<id>) opens. */
async function createFakeMap(page: Page, subject: string): Promise<void> {
  await page.goto("/learn/knowledge-map");
  // Maps are saved under a master subject. The fake account starts without one, so add a fake one first.
  await expect(page.getByRole("heading", { name: "Maps & Skills" })).toBeVisible();
  await page.getByLabel("New map subject").fill(subject);
  await page.getByRole("button", { name: "New map" }).click();
  // A new account has no master subject yet, so creating a map is refused. Add a fake one, then retry.
  const needsSubject = page.getByText("Choose a master subject first from the Learn page.");
  if (await needsSubject.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.goto("/learn");
    await page.getByRole("button", { name: "Add subject" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByLabel("Name", { exact: true }).fill("Gardening e2e");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Skip and add", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.goto("/learn/knowledge-map");
    await page.getByLabel("New map subject").fill(subject);
    await page.getByRole("button", { name: "New map" }).click();
  }
  await expect(page).toHaveURL(/\/learn\/knowledge-map\/[^/]+$/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();
}

test.describe("/learn/knowledge-map/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e173");
  });

  test("the map opens and shows its subject and status", async ({ page }) => {
    const problems = watchPage(page);
    const subject = `Garden plants ${Date.now()}`;
    await createFakeMap(page, subject);
    await expect(page.getByRole("status").filter({ hasText: "points" })).toContainText("Saved");
    await expect(page.getByRole("link", { name: "All maps" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new map shows the first-run card, and its button opens the root point", async ({ page }) => {
    const problems = watchPage(page);
    await createFakeMap(page, `First run ${Date.now()}`);
    await expect(page.getByRole("heading", { name: "Start with what you already know" })).toBeVisible();
    await page.getByRole("button", { name: "Write what you know" }).first().click();
    await expect(page.getByRole("tab", { name: "My notes" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the outline view lists the map and the map view can be selected again", async ({ page }) => {
    const problems = watchPage(page);
    await createFakeMap(page, `Outline check ${Date.now()}`);
    const view = page.getByRole("group", { name: "View" });
    await view.getByRole("button", { name: "outline" }).click();
    await expect(view.getByRole("button", { name: "outline" })).toHaveAttribute("aria-pressed", "true");
    await view.getByRole("button", { name: "map" }).click();
    await expect(view.getByRole("button", { name: "map" })).toHaveAttribute("aria-pressed", "true");
    await expectHealthy(page, problems);
  });

  test("adding a subpoint by hand shows it on the map", async ({ page }) => {
    const problems = watchPage(page);
    await createFakeMap(page, `Sunlight study ${Date.now()}`);
    // An empty map offers "Write what you know" to open the root point, then add a subpoint in the Subpoints tab.
    await page.getByRole("button", { name: "Write what you know" }).click();
    await page.getByRole("tab", { name: "Subpoints" }).click();
    const title = page.getByPlaceholder("Branch title…");
    await title.fill("Chlorophyll");
    await page.getByRole("button", { name: "Add", exact: true }).first().click();
    await expect(page.getByText("Chlorophyll").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the find box lists matching points and reports when none match", async ({ page }) => {
    const problems = watchPage(page);
    await createFakeMap(page, `Find test ${Date.now()}`);
    const find = page.getByRole("searchbox", { name: "Find a point by title or notes" });
    await find.fill("zzz-no-such-point");
    await expect(page.getByText("No point matches.")).toBeVisible();
    await find.fill("");
    await expect(page.getByText("No point matches.")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the notes and manage tabs of a point open", async ({ page }) => {
    const problems = watchPage(page);
    await createFakeMap(page, `Notes tabs ${Date.now()}`);
    await page.getByRole("button", { name: "Write what you know" }).click();
    await page.getByRole("tab", { name: "My notes" }).click();
    await expect(page.getByText("Nothing written yet.")).toBeVisible();
    await page.getByRole("button", { name: "Write", exact: true }).click();
    await expect(page.getByRole("textbox", { name: /^Notes for / })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByRole("tab", { name: "Manage" }).click();
    await expect(page.getByRole("heading", { name: "Make sense of it" })).toBeVisible();
    // Not exercised: "Make sense of it" sends the map's text to an AI model. Only shown.
    await expectHealthy(page, problems);
  });

  test("the tutor tab shows its composer and suggestions without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await createFakeMap(page, `Tutor setup ${Date.now()}`);
    await page.getByRole("button", { name: "Write what you know" }).click();
    await page.getByRole("tab", { name: "Tutor" }).click();
    // Not exercised: the tutor composer and the "Add subtopics" suggestion send a prompt to an AI model.
    // They are only checked to be shown and enabled.
    await expect(page.getByRole("button", { name: "Add subtopics" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
