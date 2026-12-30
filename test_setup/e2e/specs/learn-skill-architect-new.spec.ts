import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/learn/skill-architect/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e188");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/skill-architect/new");
    await expect(page.getByRole("heading", { name: "New skill tree" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form fields and the generate button are shown, and the button is enabled", async ({ page }) => {
    await page.goto("/learn/skill-architect/new");
    await expect(page.getByLabel("What do you want to get good at?")).toBeVisible();
    await expect(page.getByLabel("Where you are now")).toBeVisible();
    await expect(page.getByLabel("Where you want to be")).toBeVisible();
    // The button is checked only, never clicked: clicking it sends the topic to an AI model.
    await expect(page.getByRole("button", { name: "Generate Skill Tree" })).toBeEnabled();
  });

  test("an example chip fills in the topic field", async ({ page }) => {
    await page.goto("/learn/skill-architect/new");
    await page.getByRole("button", { name: "Docker", exact: true }).click();
    await expect(page.getByLabel("What do you want to get good at?")).toHaveValue("Docker");
  });

  test("a topic that is too short shows a validation message and does not generate", async ({ page }) => {
    await page.goto("/learn/skill-architect/new");
    // Validation runs in the browser before any request is sent, so no model is called.
    await page.getByLabel("What do you want to get good at?").fill("Go");
    await page.getByRole("button", { name: "Generate Skill Tree" }).click();
    await expect(page.getByText("Enter a topic of at least 3 characters")).toBeVisible();
  });

  test("the side panel explains what you get, and the note under the button says what is sent", async ({ page }) => {
    await page.goto("/learn/skill-architect/new");
    await expect(page.getByRole("heading", { name: "What you get" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Try an example" })).toBeVisible();
    await expect(page.getByText("Sent to an AI model: your topic and the answers above.", { exact: false })).toBeVisible();
  });

  test("a typed topic is kept in the draft after a reload", async ({ page }) => {
    await page.goto("/learn/skill-architect/new");
    const topic = page.getByLabel("What do you want to get good at?");
    await topic.fill("Origami E2E");
    await expect(topic).toHaveValue("Origami E2E");
    // The draft is written 300 ms after the last keystroke, so wait for that write before reloading.
    await expect
      .poll(() => page.evaluate(() => window.localStorage.getItem("learning.skill-architect.generate.v1") ?? ""), { timeout: 10_000 })
      .toContain("Origami E2E");
    await page.reload();
    await expect(page.getByLabel("What do you want to get good at?")).toHaveValue("Origami E2E", { timeout: 10_000 });
  });
});
