import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/agent-builder/profile";
const FAKE_PROFILE = "## About me\n- Test Learner Nine, fake profile for e2e\n\n## Goals\n- Practise fake interview answers\n";

test.describe("/agent-builder/profile", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e016");
  });

  test("the page loads and shows the My profile heading and the editor", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "My profile", exact: true })).toBeVisible();
    await expect(page.getByText("Tell your agents who you are once, instead of in every chat.")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Contents of profile.md" })).toBeVisible();
    await expect(page.getByText(/of 100 lines$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty profile offers a starting template that fills the editor", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const editor = page.getByRole("textbox", { name: "Contents of profile.md" });
    // Clear any text left by an earlier run so the empty state is shown.
    await editor.fill("");
    const save = page.getByRole("button", { name: "Save", exact: true });
    if (await save.isEnabled()) {
      await save.click();
      await expect(page.getByText(/profile\.md saved/)).toBeVisible();
    }
    await expect(page.getByText("0 of 100 lines")).toBeVisible();
    await page.getByRole("button", { name: "Use a starting template" }).click();
    await expect(editor).toHaveValue(/## About me/);
    await expect(editor).toHaveValue(/## How I like answers/);
    await expect(save).toBeEnabled();
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a typed profile is saved and still there after reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const editor = page.getByRole("textbox", { name: "Contents of profile.md" });
    await editor.fill(FAKE_PROFILE);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(/profile\.md saved/)).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Contents of profile.md" })).toHaveValue(/Test Learner Nine, fake profile for e2e/);
    await expect(page.getByText(/Recent changes/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Edit with AI control is visible, disabled while empty, and enabled once an instruction is typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const instruction = page.getByRole("textbox", { name: "What should the AI change?" });
    const aiButton = page.getByRole("button", { name: "Edit with AI" });
    await expect(instruction).toBeVisible();
    await expect(aiButton).toBeDisabled();
    await instruction.fill("Add that my goal is to pass a fake test");
    await expect(aiButton).toBeEnabled();
    // Not clicked: it sends the profile and the request to an AI model.
    await expectHealthy(page, problems);
  });

  test("an unsaved edit shows the unsaved label and blocks the AI edit", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const editor = page.getByRole("textbox", { name: "Contents of profile.md" });
    await editor.fill("Unsaved fake line for e2e");
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit with AI" })).toBeDisabled();
    await expect(page.getByText("Save or discard your own edit first.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
