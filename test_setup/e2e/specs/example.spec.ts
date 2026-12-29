import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/example", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e088");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/example");
    await expect(page.getByRole("heading", { name: "Example App" })).toBeVisible();
    await expect(page.getByText("A reference page built from the starter's shared components.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the three summary cards with their values", async ({ page }) => {
    await page.goto("/example");
    for (const [label, value] of [
      ["Total items", "128"],
      ["Active", "96"],
      ["Completed", "32"],
    ]) {
      const card = page.locator("div.grid [data-slot='card']").filter({ has: page.getByText(label, { exact: true }) });
      await expect(card).toBeVisible();
      await expect(card.getByText(value, { exact: true })).toBeVisible();
    }
  });

  test("the recent jobs table lists each job with its owner and status", async ({ page }) => {
    await page.goto("/example");
    await expect(page.getByText("Recent jobs", { exact: true })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Name" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Owner" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Status" })).toBeVisible();

    const rows = page.getByRole("row", { name: /Document ingest|Model evaluation|Nightly report/ });
    await expect(rows).toHaveCount(3);
    await expect(page.getByRole("row", { name: /Document ingest/ })).toContainText("Alice");
    await expect(page.getByRole("row", { name: /Document ingest/ })).toContainText("Running");
    await expect(page.getByRole("row", { name: /Model evaluation/ })).toContainText("Completed");
    await expect(page.getByRole("row", { name: /Nightly report/ })).toContainText("Queued");
  });

  test("the sidebar opens Settings and shows the signed-in username", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/example");
    const nav = page.getByRole("navigation", { name: "Example app navigation" });
    await expect(nav.getByRole("link", { name: "Overview" })).toBeVisible();
    await nav.getByRole("link", { name: "Settings" }).click();

    await expect(page).toHaveURL(/\/example\/settings$/);
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await expect(page.getByLabel("Username")).toHaveValue("e2e088");
    await expect(page.getByLabel("Email")).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("the Overview link returns from Settings to the overview", async ({ page }) => {
    await page.goto("/example/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await page.getByRole("navigation", { name: "Example app navigation" }).getByRole("link", { name: "Overview" }).click();
    await expect(page).toHaveURL(/\/example$/);
    await expect(page.getByRole("heading", { name: "Example App" })).toBeVisible();
  });

  test("on a phone the Example menu button opens the navigation", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/example");
    const menuButton = page.getByRole("button", { name: "Example menu" });
    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await menuButton.click();
    // While the menu is open the page behind it is hidden from the accessibility tree, so check the button with includeHidden.
    await expect(page.getByRole("button", { name: "Example menu", includeHidden: true })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("navigation", { name: "Example app navigation" }).getByRole("link", { name: "Settings" })).toBeVisible();
  });
});
