import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Reads the digits shown in the study phase, without the grouping spaces. */
async function studiedDigits(page: Page): Promise<string> {
  const shown = await page.locator("p.font-mono").innerText();
  return shown.replace(/\s+/g, "");
}

/** Starts a round and waits for the study phase. */
async function startRound(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Study these" })).toBeVisible();
}

/** Moves from the study phase to the recall form. */
async function hideAndRecall(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Hide and recall", exact: true }).click();
  await expect(page.getByLabel("Digits", { exact: true })).toBeVisible();
}

test.describe("/remember/memory/numbers", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e286");
  });

  test("the page loads with the Numbers heading, technique tip, level and Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    await expect(page.getByRole("heading", { level: 1, name: "Numbers", exact: true })).toBeVisible();
    await expect(page.getByText("Chunking: read the digits in groups of two or three", { exact: false })).toBeVisible();
    await expect(page.getByText(/^Level \d+: \d+ digits\.$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Memory Drills" })).toHaveAttribute("href", "/remember/memory");
    await expectHealthy(page, problems);
  });

  test("study shows as many digits as the level says, grouped in threes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    const levelLine = await page.getByText(/^Level \d+: \d+ digits\.$/).innerText();
    const expected = Number(levelLine.match(/: (\d+) digits/)?.[1]);
    await startRound(page);
    const shown = await page.locator("p.font-mono").innerText();
    expect(shown.replace(/\s+/g, "")).toMatch(/^\d+$/);
    expect(shown.replace(/\s+/g, "")).toHaveLength(expected);
    const groups = shown.trim().split(/\s+/);
    for (const group of groups.slice(0, -1)) expect(group).toHaveLength(3);
    await expectHealthy(page, problems);
  });

  test("recalling the digits exactly shows all right and a saved result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    await startRound(page);
    const digits = await studiedDigits(page);
    await hideAndRecall(page);
    await page.getByLabel("Digits", { exact: true }).fill(digits);
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${digits.length} of ${digits.length} right` })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/^Recall took \d+s\./)).toBeVisible();
    await expect(page.getByRole("button", { name: "Again", exact: true })).toBeEnabled({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("a wrong first digit is marked as missed and shows what was typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    await startRound(page);
    const digits = await studiedDigits(page);
    const wrongFirst = digits[0] === "0" ? "1" : "0";
    const typed = wrongFirst + digits.slice(1);
    await hideAndRecall(page);
    await page.getByLabel("Digits", { exact: true }).fill(typed);
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${digits.length - 1} of ${digits.length} right` })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(`Missed. You typed "${wrongFirst}"`, { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty answer asks for confirmation on the first press and scores on the second", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    await startRound(page);
    const digits = await studiedDigits(page);
    await hideAndRecall(page);
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByText("Nothing typed yet. Press the button again to see the answers anyway.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `0 of ${digits.length} right` })).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("the 'Now use it on something of yours' panel is present and its save button is set up", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    await startRound(page);
    const digits = await studiedDigits(page);
    await hideAndRecall(page);
    await page.getByLabel("Digits", { exact: true }).fill(digits);
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${digits.length} of ${digits.length} right` })).toBeVisible({ timeout: 15_000 });
    // The panel is only checked, not submitted, so no review item is written to the account.
    await page.getByText("Now use it on something of yours", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Save to spaced review", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
