import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /chat/agents?agent=builtin-social-posts (the built-in "Social Posts" agent).
// No test clicks Start, Send or a starter, because each one sends text to a model.
test.describe("/chat/agents?agent=builtin-social-posts", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e036");
  });

  test("the page opens with the Social Posts agent selected in the agent picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-social-posts");
    await expect(page.getByRole("button", { name: "Switch agent. Social Posts" }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Social Posts help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Turns one idea into ready-to-paste posts that fit the platform and sound like you.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the post, platform and voice fields, a More options section, and a disabled Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-social-posts");
    await expect(page.getByRole("heading", { name: "How can Social Posts help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("What is the post about?")).toBeVisible();
    await expect(page.getByLabel(/^Platform/)).toHaveValue("LinkedIn");
    await expect(page.getByLabel(/^Your voice/)).toBeVisible();
    await expect(page.getByText("More options")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
    await expect(page.getByText("No conversation selected")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("More options reveals the count, liked posts and earlier context fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-social-posts");
    await expect(page.getByText("More options")).toBeVisible({ timeout: 20_000 });
    await page.getByText("More options").click();
    await expect(page.getByLabel(/^Number of posts/)).toBeVisible();
    await expect(page.getByLabel(/^Posts you liked/)).toBeVisible();
    await expect(page.getByLabel(/^Earlier context/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing a fake topic enables Start, and clearing it disables Start again, without starting a chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-social-posts");
    const topic = page.getByLabel("What is the post about?");
    await expect(topic).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await expect(start).toBeDisabled();
    await topic.fill("Fake launch: a tiny garden tool");
    await expect(topic).toHaveValue("Fake launch: a tiny garden tool");
    await expect(start).toBeEnabled();
    await topic.fill("");
    await expect(start).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the platform list offers the networks, and Other lets you type your own", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-social-posts");
    const platform = page.getByLabel(/^Platform/);
    await expect(platform).toHaveValue("LinkedIn", { timeout: 20_000 });
    await expect(platform.locator("option", { hasText: "Threads" })).toHaveCount(1);
    await platform.selectOption("Threads");
    await expect(platform).toHaveValue("Threads");
    await platform.selectOption({ label: "Other (type your own)" });
    const own = page.getByLabel("Platform: your own");
    await expect(own).toBeVisible();
    await own.fill("Fake forum: Gardeners Corner");
    await expect(own).toHaveValue("Fake forum: Gardeners Corner");
    await expectHealthy(page, problems);
  });

  test("the agent picker lists Social Posts and can be searched for it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-social-posts");
    const picker = page.getByRole("button", { name: "Switch agent. Social Posts" }).first();
    await expect(picker).toBeVisible({ timeout: 20_000 });
    await picker.click();
    const search = page.getByPlaceholder("Search agents");
    await expect(search).toBeVisible();
    await search.fill("Social Posts");
    await expect(page.getByRole("button", { name: /Social Posts/ }).last()).toBeVisible();
    await search.fill("Zzz no such fake agent");
    await expect(page.getByText(/No agent matches/)).toBeVisible();
    // Only the header trigger ("Switch agent. Social Posts") remains; no result row is listed.
    await expect(page.getByRole("button", { name: /Social Posts/ })).toHaveCount(1);
    await expectHealthy(page, problems);
  });
});
