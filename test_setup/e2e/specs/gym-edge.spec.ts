import { expect, test } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const USER = "e2e359";
const FILE = path.join(process.env.E2E_DATA_DIR ?? "/tmp/opencode/e2e-data", "user-data", USER, "gym.edge.json");

/** Writes this account's lines straight to the test data folder, so no model is needed. */
function seed(lines: unknown[]) {
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify(lines));
}

const openLine = () => ({
  id: "seeded-line",
  name: "E2E explaining",
  proven: 0,
  history: [],
  open: { level: 1, call: false, task: "E2E task: explain a fake gadget.", startedAt: new Date().toISOString(), submittedAt: null, response: "" },
});

test.describe("/gym/edge", () => {
  // One account and one data file, so these cannot run side by side.
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    seed([]);
    await signIn(page, USER);
  });

  test("first run shows the heading, the empty state and a disabled Add button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/edge");
    await expect(page.getByRole("heading", { name: "The Edge", level: 1 })).toBeVisible();
    await expect(page.getByText("No lines yet.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add line" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("adding a line shows level 1, its rules and both calls, and survives a reload", async ({ page }) => {
    await page.goto("/gym/edge");
    await page.getByLabel("Skill to push").fill("E2E explaining");
    await page.getByRole("button", { name: "Add line" }).click();
    await expect(page.getByRole("heading", { name: "Your bar: level 1" })).toBeVisible();
    await expect(page.getByText("Send within 5:00.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Yes, I will" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Probably not" })).toBeEnabled();
    await page.reload();
    await expect(page.getByRole("button", { name: /E2E explaining/ }).first()).toBeVisible();
  });

  test("removing a line needs a second tap", async ({ page }) => {
    await page.goto("/gym/edge");
    await page.getByLabel("Skill to push").fill("E2E remove me");
    await page.getByRole("button", { name: "Add line" }).click();
    await page.getByRole("button", { name: "Remove this line" }).click();
    await page.getByRole("button", { name: /Tap again to remove/ }).click();
    await expect(page.getByText("No lines yet.", { exact: false })).toBeVisible();
  });

  test("an open bar shows the task and clock, and the draft survives a reload", async ({ page }) => {
    const problems = watchPage(page);
    seed([openLine()]);
    await page.goto("/gym/edge");
    await expect(page.getByText("E2E task: explain a fake gadget.")).toBeVisible();
    await expect(page.getByRole("timer")).toHaveText(/^[45]:\d\d$/);
    await expect(page.getByRole("button", { name: "Send it" })).toBeDisabled();
    await page.getByLabel("Your answer").fill("three fake words");
    await expect(page.getByText("3 words")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Your answer")).toHaveValue("three fake words");
    await expectHealthy(page, problems);
  });

  test("stopping needs a second tap, counts as a miss and offers the same level again", async ({ page }) => {
    seed([openLine()]);
    await page.goto("/gym/edge");
    await page.getByRole("button", { name: "Stop", exact: true }).click();
    await page.getByRole("button", { name: "Tap again: this counts as a miss" }).click();
    await expect(page.getByRole("heading", { name: "Level 1 not cleared yet" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your bar: level 1" })).toBeVisible();
    await expect(page.getByText("You said “probably not” 1 time and cleared 0 of those.", { exact: false })).toBeVisible();
  });

  test("a starter skill adds a line in one tap and opens level 1", async ({ page }) => {
    await page.goto("/gym/edge");
    await page.getByRole("button", { name: "Saying no politely" }).click();
    await expect(page.getByRole("heading", { name: "Your bar: level 1" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Saying no politely/ }).first()).toBeVisible();
  });

  test("the layout fits a phone screen without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    seed([openLine()]);
    await page.goto("/gym/edge");
    await expect(page.getByLabel("Your answer")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
