import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The page notice. The Next.js dev indicator also has role="status" while it renders, so target the notice paragraph.
const notice = (page: Page) => page.locator('p[role="status"]');

test.describe("/remember/memory/palace", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e287");
  });

  test("the page loads and shows its heading, blurb and technique", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/palace");
    await expect(page.getByRole("heading", { name: "Memory Palace", level: 1 })).toBeVisible();
    await expect(page.getByText("Save a route you know well, place items along it, then walk it again to recall them.")).toBeVisible();
    await expect(page.getByText("How the technique works")).toBeVisible();
    await expect(page.getByText("Use a place you can walk in your head.", { exact: false })).toBeAttached();
    await expect(page.getByRole("link", { name: "← Memory Drills" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("create a palace with fake places and see it listed", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Test Garden ${Date.now()}`;
    await page.goto("/remember/memory/palace");
    await page.getByRole("button", { name: "New palace" }).click();

    await expect(page.getByRole("heading", { name: "New palace", level: 2 })).toBeVisible();
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Places along your route, one per line (3 to 20)").fill("Gate\nBench\nFountain\nShed");
    await expect(page.getByText("4 places. Ready to save.")).toBeVisible();
    await page.getByRole("button", { name: "Save palace" }).click();

    await expect(notice(page)).toHaveText(`Saved ${name}.`);
    const item = page.getByRole("listitem").filter({ hasText: name });
    await expect(item.getByRole("heading", { name, level: 3 })).toBeVisible();
    const stops = item.getByRole("list", { name: "Stops in order" }).getByRole("listitem");
    await expect(stops).toHaveText(["1Gate", "2Bench", "3Fountain", "4Shed"]);
    await expectHealthy(page, problems);
  });

  test("validation messages for a blank name and too few places", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/palace");
    await page.getByRole("button", { name: "New palace" }).click();

    await page.getByRole("button", { name: "Save palace" }).click();
    await expect(page.getByText("Give your palace a name.", { exact: true })).toBeVisible();

    await page.getByLabel("Name").fill("Too Short");
    await page.getByLabel("Places along your route, one per line (3 to 20)").fill("Only one");
    await page.getByRole("button", { name: "Save palace" }).click();
    await expect(page.getByText("Add at least 3 places, one per line.", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("heading", { name: "New palace", level: 2 })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("walk a palace: place items at each stop, then recall them in order", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Test Walk ${Date.now()}`;
    await page.goto("/remember/memory/palace");
    await page.getByRole("button", { name: "New palace" }).click();
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Places along your route, one per line (3 to 20)").fill("Porch\nHall\nStairs\nAttic");
    await page.getByRole("button", { name: "Save palace" }).click();
    await expect(notice(page)).toHaveText(`Saved ${name}.`);

    const item = page.getByRole("listitem").filter({ hasText: name });
    const train = item.getByRole("button", { name: /^Train · \d+ items$/ });
    await expect(train).toBeEnabled();
    const count = Number((await train.textContent())?.match(/· (\d+) items/)?.[1]);
    expect(count).toBeGreaterThanOrEqual(3);
    await train.click();

    const walk = page.getByRole("region", { name: `Walking ${name}` });
    const items: string[] = [];
    for (let i = 0; i < count; i++) {
      await expect(walk.getByText(`Stop ${i + 1} of ${count} in ${name}`)).toBeVisible();
      items.push((await walk.locator("p.text-3xl").textContent()) ?? "");
      await walk.getByRole("button", { name: i + 1 < count ? "Next place" : "Recall the items" }).click();
    }

    await expect(walk.getByRole("heading", { name: `Walk ${name} again. What is at each place?` })).toBeVisible();
    const places = ["Porch", "Hall", "Stairs", "Attic"];
    for (const [i, value] of items.entries()) {
      await walk.getByLabel(`${i + 1}. ${places[i]}`, { exact: true }).fill(value);
    }
    await walk.getByRole("button", { name: "Check my answer" }).click();

    await expect(walk.getByRole("heading", { name: `${count} of ${count} in the right place` })).toBeVisible();
    await expect(walk.getByText("Recall took", { exact: false })).toBeVisible();
    await walk.getByRole("button", { name: "Back to my palaces" }).click();
    await expect(page.getByRole("region", { name: `Walking ${name}` })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("edit a palace name and delete it with the two-step confirm", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Test Edit ${Date.now()}`;
    const renamed = `${name} Renamed`;
    await page.goto("/remember/memory/palace");
    await page.getByRole("button", { name: "New palace" }).click();
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Places along your route, one per line (3 to 20)").fill("Door\nMat\nHook");
    await page.getByRole("button", { name: "Save palace" }).click();
    await expect(notice(page)).toHaveText(`Saved ${name}.`);

    const item = page.getByRole("listitem").filter({ hasText: name });
    await item.getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit palace", level: 2 })).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue(name);
    await page.getByLabel("Name").fill(renamed);
    await page.getByRole("button", { name: "Save palace" }).click();
    await expect(notice(page)).toHaveText(`Saved ${renamed}.`);

    const renamedItem = page.getByRole("listitem").filter({ hasText: renamed });
    await renamedItem.getByRole("button", { name: "Delete", exact: true }).click();
    await renamedItem.getByRole("button", { name: `Tap again to delete ${renamed}` }).click();
    await expect(notice(page)).toHaveText(`Deleted ${renamed}.`);
    await expect(page.getByRole("heading", { name: renamed, level: 3 })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
