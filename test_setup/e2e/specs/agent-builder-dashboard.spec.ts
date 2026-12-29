import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e013");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/dashboard");
    await expect(page.getByRole("heading", { name: "Agent noticeboard", exact: true })).toBeVisible();
    await expect(page.getByText("Check agent suggestions before you act on them.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the three tabs open their content: Noticeboard, dashboard.md and notes.md", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/dashboard");

    await expect(page.getByRole("tab", { name: "Noticeboard" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Open topics/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Notes", exact: true })).toBeVisible();

    await page.getByRole("tab", { name: "dashboard.md" }).click();
    await expect(page.getByRole("tab", { name: "dashboard.md" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("region", { name: "Edit dashboard.md with AI" })).toBeVisible();
    await expect(page.getByLabel("Contents of dashboard.md")).toBeVisible();

    await page.getByRole("tab", { name: "notes.md" }).click();
    await expect(page.getByRole("tab", { name: "notes.md" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("region", { name: "Edit notes.md with AI" })).toBeVisible();
    await expect(page.getByLabel("Contents of notes.md")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the topic form is shown with its fields, and Add topic is off until a topic is typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/dashboard");
    await expect(page.getByLabel("Topic", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Note", { exact: true })).toBeVisible();
    const add = page.getByRole("button", { name: "Add topic" });
    await expect(add).toBeDisabled();
    await page.getByLabel("Topic", { exact: true }).fill("Revise SQL joins");
    await expect(add).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a learner adds a topic with a note, marks it done, and reopens it", async ({ page }) => {
    const problems = watchPage(page);
    const title = `Revise SQL joins ${Date.now()}`;
    await page.goto("/agent-builder/dashboard");

    await page.getByLabel("Topic", { exact: true }).fill(title);
    await page.getByLabel("Note", { exact: true }).fill("Got two questions wrong on left joins");
    await page.getByRole("button", { name: "Add topic" }).click();

    await expect(page.getByText("Added to the dashboard")).toBeVisible({ timeout: 20_000 });
    const card = page.getByRole("listitem").filter({ hasText: title });
    await expect(card).toBeVisible();
    await expect(card.getByText("Got two questions wrong on left joins")).toBeVisible();

    await card.getByRole("button", { name: "Done", exact: true }).click();
    await expect(page.getByText("Marked done")).toBeVisible({ timeout: 20_000 });
    await expect(card).toHaveCount(0);

    const doneSection = page.locator("details").filter({ hasText: "Done (" });
    await doneSection.locator("summary").click();
    await expect(doneSection.getByText(title)).toBeVisible();

    await page.getByRole("button", { name: `Reopen ${title}` }).click();
    await expect(page.getByText("Reopened")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("notes.md can be edited by hand and saved, and Save stays off until there is a change", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/dashboard");
    await page.getByRole("tab", { name: "notes.md" }).click();

    const save = page.getByRole("button", { name: "Save", exact: true }).last();
    const textarea = page.getByLabel("Contents of notes.md");
    await expect(textarea).toBeVisible();
    await expect(save).toBeDisabled();

    const line = `Fake study note ${Date.now()}`;
    await textarea.fill(`${await textarea.inputValue()}\n\n${line}`.trimStart());
    await expect(page.getByText("Unsaved changes").last()).toBeVisible();
    await expect(save).toBeEnabled();
    await save.click();

    await expect(page.getByText("notes.md saved")).toBeVisible({ timeout: 20_000 });
    await expect(save).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("AI edit controls are shown, but nothing is sent to a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/dashboard");
    await page.getByRole("tab", { name: "dashboard.md" }).click();
    const region = page.getByRole("region", { name: "Edit dashboard.md with AI" });
    await expect(region.getByLabel("What should the AI change?")).toBeVisible();
    await expect(region.locator("form").getByRole("button")).toBeDisabled();
    await expectHealthy(page, problems);
  });
});
