import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/path/map", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e236");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map");
    await expect(page.getByRole("heading", { name: "Path map" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first-run form shows the fields and both creation buttons", async ({ page }) => {
    const problems = watchPage(page);
    // /path/map/new always shows the setup form, so this does not depend on the account's existing paths.
    await page.goto("/path/map/new");
    await expect(page.getByRole("heading", { name: "New path" })).toBeVisible();
    await expect(page.getByRole("group", { name: "What kind of field is it?" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Medicine and health care" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Sport and fitness" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Any other field" })).toBeVisible();
    await expect(page.getByLabel("Your goal")).toBeVisible();
    await expect(page.getByLabel("Your field")).toBeVisible();
    await expect(page.getByLabel("Country")).toBeVisible();
    await expect(page.getByLabel("Where are you now?")).toBeVisible();
    // Visible and enabled, but NOT clicked: it sends the answers to the AI model.
    await expect(page.getByRole("button", { name: "Draft my path with AI" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Use a starter template (no AI)" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "Cancel" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form asks for a goal and a field before it creates anything", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    await page.getByRole("button", { name: "Use a starter template (no AI)" }).click();
    await expect(page.getByText("Add your goal and your field first.", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Your goal")).toHaveAttribute("aria-invalid", "true");
    await expectHealthy(page, problems);
  });

  test("a starter template creates a path that can be ticked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map/new");
    // Fake data only. A starter template makes no AI call.
    await page.getByRole("radio", { name: "Any other field" }).check();
    await page.getByLabel("Your goal").fill("Open a small test bakery");
    await page.getByLabel("Your field").fill("Baking");
    await page.getByRole("button", { name: "Use a starter template (no AI)" }).click();

    await expect(page).toHaveURL(/\/path\/map$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Open a small test bakery" })).toBeVisible();
    await expect(page.getByText("You are here")).toBeVisible();
    await expect(page.getByText(/0 of \d+ checkpoints ticked/)).toBeVisible();

    // Tick the first checkpoint of the stage that is open.
    await page.getByRole("checkbox").first().check();
    await expect(page.getByText(/1 of \d+ checkpoints ticked/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the next step card ticks the next checkpoint and the progress updates", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map");
    // Wait for hydration: a click before it does nothing on this slow QA server.
    await page.waitForLoadState("networkidle");
    // Only check the card if an active path exists; the form case is covered above.
    const mark = page.getByRole("button", { name: "Mark this done", exact: true });
    if (await mark.count()) {
      const progress = page.getByRole("progressbar", { name: "Path progress" });
      const before = await progress.getAttribute("aria-valuetext");
      await mark.click();
      await expect(progress).not.toHaveAttribute("aria-valuetext", before ?? "");
    } else {
      // No active path: the page shows the setup form instead.
      await expect(page.getByRole("button", { name: "Draft my path with AI" })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the sources and the AI draft controls are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/map");
    // Only check the page if an active path exists; the form case is covered above.
    const hasMap = await page.getByRole("heading", { name: "Sources" }).isVisible().catch(() => false);
    if (hasMap) {
      await expect(page.getByRole("button", { name: "Edit stages" })).toBeEnabled();
      await expect(page.getByText("Edit goal and details")).toBeVisible();
      await expect(page.getByText("Draft again with AI")).toBeVisible();
    } else {
      await expect(page.getByRole("button", { name: "Draft my path with AI" })).toBeEnabled();
    }
    await expectHealthy(page, problems);
  });
});
