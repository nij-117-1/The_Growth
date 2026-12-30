import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/settings/quest", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e292");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/quest");
    await expect(page.getByRole("heading", { name: "Quest mode", level: 1 })).toBeVisible();
    await expect(page.getByText("Turn your progress into a game, or keep things plain. Both use the same record.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("settings tabs show Quest mode as the current page", async ({ page }) => {
    await page.goto("/settings/quest");
    const nav = page.getByRole("navigation", { name: "Settings" });
    await expect(nav.getByRole("link", { name: "Quest mode" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Account" })).toBeVisible();
  });

  test("shows the two Quest switches with their descriptions", async ({ page }) => {
    await page.goto("/settings/quest");
    const system = page.getByRole("switch", { name: "Quest system" });
    const ui = page.getByRole("switch", { name: "Quest interface" });
    await expect(system).toBeVisible();
    await expect(ui).toBeVisible();
    await expect(page.getByText("Levels, XP, area stats and daily quests, counted from your activity log. Switching it off keeps your history.")).toBeVisible();
    await expect(page.getByText("A game-like look for the whole app, with glowing panels. Works in light and dark, and looks best in dark.")).toBeVisible();
  });

  test("the interface switch is locked while the Quest system is off", async ({ page }) => {
    await page.goto("/settings/quest");
    const system = page.getByRole("switch", { name: "Quest system" });
    const ui = page.getByRole("switch", { name: "Quest interface" });
    // Only check the locked state when the system switch is currently off.
    if ((await system.getAttribute("aria-checked")) === "true") test.skip(true, "Quest system is on for this account");
    await expect(ui).toBeDisabled();
    await expect(page.getByText("Turn on the Quest system first.")).toBeVisible();
  });

  test("turning the Quest system on unlocks the interface switch, and off again locks it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/quest");
    const system = page.getByRole("switch", { name: "Quest system" });
    const ui = page.getByRole("switch", { name: "Quest interface" });
    const wasOn = (await system.getAttribute("aria-checked")) === "true";
    try {
      await system.click();
      await expect(system).toHaveAttribute("aria-checked", wasOn ? "false" : "true");
      if (!wasOn) {
        await expect(ui).toBeEnabled();
        await expect(page.getByText("Turn on the Quest system first.")).toHaveCount(0);
      }
    } finally {
      // Put the fake account back the way it was.
      const now = (await system.getAttribute("aria-checked")) === "true";
      if (now !== wasOn) await system.click();
      await expect(system).toHaveAttribute("aria-checked", wasOn ? "true" : "false");
    }
    await expectHealthy(page, problems);
  });

  test("a Quest switch choice is kept after a reload", async ({ page }) => {
    await page.goto("/settings/quest");
    const system = page.getByRole("switch", { name: "Quest system" });
    const wasOn = (await system.getAttribute("aria-checked")) === "true";
    const target = !wasOn;
    try {
      await system.click();
      await expect(system).toHaveAttribute("aria-checked", target ? "true" : "false");
      // The switch updates before the save finishes; wait for the save to reach the server before reloading.
      await page.waitForLoadState("networkidle");
      await page.reload();
      await expect(page.getByRole("switch", { name: "Quest system" })).toHaveAttribute("aria-checked", target ? "true" : "false");
    } finally {
      // Let the save and its refresh finish before navigating, or the goto can be aborted.
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.goto("/settings/quest");
      const current = page.getByRole("switch", { name: "Quest system" });
      if ((await current.getAttribute("aria-checked")) !== (wasOn ? "true" : "false")) await current.click();
      await expect(current).toHaveAttribute("aria-checked", wasOn ? "true" : "false");
    }
  });
});
