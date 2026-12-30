import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * Opens a new session, so the setup form starts empty of earlier input. The page opens straight on the
 * last used session, and the session switcher sits in the title bar.
 * "Start debate" and the model-backed buttons (Suggest topics, Sharpen) are never clicked here.
 */
async function openSetup(page: Page): Promise<void> {
  await page.goto("/communicate/debate");
  await page.getByRole("button", { name: /^Sessions\. Current:/ }).click({ timeout: 20_000 });
  await page.getByRole("button", { name: "New debate", exact: true }).click();
  await expect(page.getByLabel("What do you want to argue about?")).toHaveValue("Universal Basic Income", { timeout: 20_000 });
}

test.describe("/communicate/debate", () => {
  // Every test signs in as the same account, and "New debate" changes that account's session list.
  // Running them one after another keeps the switcher steady; the file's own tests never share a worker.
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e050");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/debate");
    await expect(page.getByRole("heading", { name: "Debate Engine", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the form, and the description opens from the info button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/debate");
    await expect(page.getByLabel("What do you want to argue about?")).toBeVisible({ timeout: 20_000 });
    const description = page.getByText("Practise defending a position.", { exact: false });
    await expect(description).toBeHidden();
    await page.getByRole("button", { name: "About Debate Engine" }).click();
    await expect(description).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new session shows the setup form with the side choices and Start debate", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await expect(page.getByText("Your side", { exact: true })).toBeVisible();
    await expect(page.getByText("For", { exact: true })).toBeVisible();
    await expect(page.getByText("Against", { exact: true })).toBeVisible();
    await expect(page.getByText("Both", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start debate" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Suggest topics" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Surprise me replaces the topic with a different preset", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    const topic = page.getByLabel("What do you want to argue about?");
    await expect(topic).toHaveValue("Universal Basic Income");
    await page.getByRole("button", { name: "Surprise me" }).click();
    await expect(topic).not.toHaveValue("Universal Basic Income");
    await expect(topic).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("a typed topic and the Both side are kept on screen", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    const topic = page.getByLabel("What do you want to argue about?");
    await topic.fill("A four-day work week should be the norm");
    await expect(topic).toHaveValue("A four-day work week should be the norm");
    await page.getByText("Both", { exact: true }).click();
    await expect(page.getByRole("radio", { name: /^Both/ })).toBeChecked();
    await expectHealthy(page, problems);
  });

  test("an empty topic shows the validation message and no debate starts", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await page.getByLabel("What do you want to argue about?").fill("");
    await page.getByRole("button", { name: "Start debate" }).click();
    await expect(page.getByText("Type a topic, or press Surprise me.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start debate" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the record panel is hidden until a debate has been judged", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await expect(page.getByText("Your record", { exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
