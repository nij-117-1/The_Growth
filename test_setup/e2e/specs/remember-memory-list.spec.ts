import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/remember/memory/list", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e284");
  });

  test("the page loads and shows its heading, blurb and technique", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/list");
    await expect(page.getByRole("heading", { name: "Shopping list", level: 1 })).toBeVisible();
    await expect(page.getByText("Study a list, then type it back in the same order.")).toBeVisible();
    await expect(page.getByText("Chain the items", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first-run state shows the level and a Start button, and Back returns to Memory Drills", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/list");
    await expect(page.getByText(/Level \d+: \d+ items\./)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
    await page.getByRole("link", { name: "← Memory Drills" }).click();
    await expect(page).toHaveURL(/\/remember\/memory$/);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("study the list, then type it back in order and see the result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/list");
    await page.getByRole("button", { name: "Start" }).click();

    const round = page.getByRole("region", { name: "Round" });
    await expect(round.getByRole("heading", { name: "Study these" })).toBeVisible();
    const words = await round.getByRole("listitem").allTextContents();
    expect(words.length).toBeGreaterThanOrEqual(4);

    await page.getByRole("button", { name: "Hide and recall" }).click();
    await expect(round.getByRole("heading", { name: "Type the list in the same order" })).toBeVisible();
    for (const [i, word] of words.entries()) {
      await page.getByLabel(`Item ${i + 1}`, { exact: true }).fill(word);
    }
    await page.getByRole("button", { name: "Check my answer" }).click();

    await expect(page.getByRole("heading", { name: `${words.length} of ${words.length} right` })).toBeVisible();
    await expect(page.getByText("Recall took", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Again" })).toBeEnabled({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("a wrong item is marked as missed with what was typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/list");
    await page.getByRole("button", { name: "Start" }).click();

    const round = page.getByRole("region", { name: "Round" });
    const words = await round.getByRole("listitem").allTextContents();
    await page.getByRole("button", { name: "Hide and recall" }).click();
    await page.getByLabel("Item 1", { exact: true }).fill("zzqwx");
    for (const [i, word] of words.entries()) {
      if (i === 0) continue;
      await page.getByLabel(`Item ${i + 1}`, { exact: true }).fill(word);
    }
    await page.getByRole("button", { name: "Check my answer" }).click();

    await expect(page.getByRole("heading", { name: `${words.length - 1} of ${words.length} right` })).toBeVisible();
    await expect(page.getByText('Missed. You typed "zzqwx"')).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("checking with nothing typed asks for a second press, then shows the answers", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/list");
    await page.getByRole("button", { name: "Start" }).click();

    await page.getByRole("button", { name: "Hide and recall" }).click();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByText(/Nothing typed yet/)).toBeVisible();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByRole("heading", { name: /^\d+ of \d+ right$/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Use it on something of yours saves a fake cue to spaced review", async ({ page }) => {
    const problems = watchPage(page);
    // Saving needs an active master subject. Set one up on the Learn page if this account has none.
    await page.goto("/learn");
    if ((await page.getByText("In use").count()) === 0) {
      if ((await page.getByText("No master subjects yet").count()) > 0) {
        await page.getByRole("button", { name: "Add your first subject" }).click();
        await page.getByLabel("Name", { exact: true }).fill("Fake subject Orchard Studies");
        await page.getByRole("button", { name: "Next" }).click();
        await page.getByRole("button", { name: "Skip and add" }).click();
        await expect(page.getByText("Fake subject Orchard Studies")).toBeVisible({ timeout: 15_000 });
      }
      if ((await page.getByRole("button", { name: "Select and continue" }).count()) > 0) {
        await page.getByRole("button", { name: "Select and continue" }).first().click();
        await expect(page).not.toHaveURL(/\/learn$/, { timeout: 20_000 });
      }
    }
    await page.goto("/remember/memory/list");
    await page.getByRole("button", { name: "Start" }).click();
    await page.getByRole("button", { name: "Hide and recall" }).click();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByRole("heading", { name: /^\d+ of \d+ right$/ })).toBeVisible();

    await page.getByText("Now use it on something of yours").click();
    await page.getByLabel("Your cue, such as a name, a fact or a number you need").fill("Fake cue Quill bakery");
    await page.getByLabel("What you want to remember").fill("Fake answer: sourdough on Tuesdays");
    await page.getByRole("button", { name: "Save to spaced review" }).click();
    await expect(page.getByText("Saved. It will come back for review.")).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
