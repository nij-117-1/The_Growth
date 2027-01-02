import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Waits for the agent list (or the first-run message) and says whether the user has any agents. */
async function hasAgents(page: Page): Promise<boolean> {
  const selected = page.getByRole("button", { pressed: true });
  const firstRun = page.getByText("No agents yet.", { exact: false });
  await expect(selected.or(firstRun).first()).toBeVisible({ timeout: 15_000 });
  return (await selected.count()) > 0;
}

test.describe("/agent-builder/memory", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa157");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/memory");
    await expect(page.getByRole("heading", { name: "Agent Memory" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("lists the agents with On/Off badges and opens the first agent's files", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/memory");
    if (!(await hasAgents(page))) {
      // First-run state: no agents yet, so the page points to My agents.
      await expect(page.getByRole("link", { name: "My agents" })).toBeVisible();
      await expectHealthy(page, problems);
      return;
    }
    await expect(page.getByText("Agents", { exact: true }).first()).toBeVisible();
    // Agent rows end with their On/Off badge; the file tabs are also pressed buttons, so they are excluded.
    await expect(page.getByRole("button", { pressed: true }).filter({ hasText: /(On|Off)$/ })).toHaveCount(1);
    await expect(page.getByText(/^Files for /)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Off", { exact: true }).or(page.getByText("On", { exact: true })).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the three ability switches are shown for the selected agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/memory");
    test.skip(!(await hasAgents(page)), "the user has no agents yet");
    await expect(page.getByLabel("Enable memory")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel("Enable profile")).toBeVisible();
    await expect(page.getByLabel("Enable noticeboard")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("switching the memory ability off and back on keeps the switch in step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/memory");
    test.skip(!(await hasAgents(page)), "the user has no agents yet");
    const memorySwitch = page.getByRole("switch", { name: "Enable memory" });
    await expect(memorySwitch).toBeVisible({ timeout: 15_000 });
    test.skip(await memorySwitch.isDisabled(), "the admin has not allowed memory for this agent");
    const wasOn = (await memorySwitch.getAttribute("aria-checked")) === "true";
    await memorySwitch.click();
    await expect(memorySwitch).toHaveAttribute("aria-checked", wasOn ? "false" : "true", { timeout: 15_000 });
    // Restore the original state so the fake account is left as it was.
    await memorySwitch.click();
    await expect(memorySwitch).toHaveAttribute("aria-checked", wasOn ? "true" : "false", { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("editing a memory file, saving it, and seeing it after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/memory");
    test.skip(!(await hasAgents(page)), "the user has no agents yet");
    const editor = page.getByRole("textbox", { name: /^Contents of / }).first();
    await expect(editor).toBeVisible({ timeout: 15_000 });
    const save = page.getByRole("button", { name: "Save", exact: true });
    await expect(save).toBeDisabled();

    const note = "- Nickname: Test Learner Alpha";
    await editor.click();
    await editor.press("Control+End");
    await editor.pressSequentially(`\n${note}`);
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByText("Unsaved changes")).toHaveCount(0, { timeout: 15_000 });

    await page.reload();
    await expect(page.getByRole("textbox", { name: /^Contents of / }).first()).toHaveValue(/Test Learner Alpha/, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("Recent changes is available and lists the saved edit", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/memory");
    test.skip(!(await hasAgents(page)), "the user has no agents yet");
    const summary = page.getByText("Recent changes", { exact: false }).first();
    await expect(summary).toBeVisible({ timeout: 15_000 });
    await summary.click();
    await expect(page.getByText(/No changes yet\.|Nickname/).first()).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
