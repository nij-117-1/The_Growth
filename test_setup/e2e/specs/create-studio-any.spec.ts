import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. This page never calls an AI model: it only stores the field and links to tools.
const FAKE_FIELD = "beekeeping";

test.describe("/create/studio/any", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e067");
  });

  test("the page loads and shows its heading, field input and five tools", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/any");
    await expect(page.getByRole("heading", { name: "Your field", level: 1 })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your field" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Five tools for your field", level: 2 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("empty first run: the field is empty and no error is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/any");
    const field = page.getByRole("textbox", { name: "Your field" });
    await expect(field).toHaveValue("");
    await expect(field).toHaveAttribute("placeholder", "e.g. pottery, chess, teaching");
    // The page's own alert text, not Next.js's empty route announcer (also role="alert").
    await expect(page.getByText("Type a field first", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("typing a field keeps it after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/any");
    const field = page.getByRole("textbox", { name: "Your field" });
    await field.fill(FAKE_FIELD);
    await expect(field).toHaveValue(FAKE_FIELD);
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Your field" })).toHaveValue(FAKE_FIELD, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the five common tools link to their exercise pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/any");
    const section = page.getByRole("region", { name: "Five tools for your field" });
    const tools = [
      { name: /^Learn a technique/, href: "/gym/x/studio-any-learn" },
      { name: /^Daily drill/, href: "/gym/x/studio-any-drill" },
      { name: /^Study a master/, href: "/gym/x/studio-any-master" },
      { name: /^Make a project/, href: "/gym/x/studio-any-project" },
      { name: /^Get feedback/, href: "/gym/x/studio-any-feedback" },
    ];
    for (const tool of tools) {
      await expect(section.getByRole("link", { name: tool.name })).toHaveAttribute("href", tool.href);
    }
    await expectHealthy(page, problems);
  });

  test("opening Daily drill shows its exercise page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/any");
    await page.getByRole("link", { name: /^Daily drill/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-any-drill$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to all studios", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/any");
    await page.getByRole("link", { name: "← All studios" }).click();
    await expect(page).toHaveURL(/\/create\/studio\/?$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Craft Studios", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
