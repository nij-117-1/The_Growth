import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /tools/social-posts. It only redirects to /chat/agents?agent=builtin-social-posts.
// The Start button, the starter prompts and Send are never clicked, because they send text to a model.
test.describe("/tools/social-posts", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e346");
  });

  test("the old tool address redirects to the Social Posts agent in Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/social-posts");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-social-posts/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Social Posts help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the empty state shows the description, the topic and platform fields, and Start enabled because Platform has a default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/social-posts");
    await expect(page.getByText("Turns one idea into ready-to-paste posts that fit the platform and sound like you.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("What is the post about?")).toHaveValue("");
    await expect(page.getByLabel(/^Platform/)).toHaveValue("LinkedIn");
    // Start is only disabled when every field is blank; the Platform default keeps it enabled.
    // Clicking it would submit with a missing topic, so it is not clicked here.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expect(page.getByText("What you enter is sent to the AI model.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a fake topic is kept in the field and Start stays enabled, without clicking Start", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/social-posts");
    const topic = page.getByLabel("What is the post about?");
    await expect(topic).toBeVisible({ timeout: 20_000 });
    await topic.fill("Fake launch: a tiny garden tool");
    await expect(topic).toHaveValue("Fake launch: a tiny garden tool");
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the agent picker says No agent matches with curly quotes for a search with no result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/social-posts");
    const picker = page.getByRole("button", { name: "Switch agent. Social Posts" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    await page.getByPlaceholder("Search agents").fill("Zzz fake agent");
    await expect(page.getByText("No agent matches \u201cZzz fake agent\u201d.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
