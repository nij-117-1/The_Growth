import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Creating a map (or starting one from study) runs a background model call for its guide,
// so these tests never submit a new subject. They check the form, the tabs and the dialogs only.
test.describe("/learn/knowledge-map", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e172");
  });

  test("the page loads, shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/knowledge-map");
    await expect(page.getByRole("heading", { name: "Maps & Skills" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Knowledge Maps" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Skill Trees" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Knowledge Maps tab shows the new-map form", async ({ page }) => {
    await page.goto("/learn/knowledge-map");
    await expect(page.getByRole("tab", { name: "Knowledge Maps" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("New map subject")).toBeVisible();
    await expect(page.getByLabel("New map subject")).toBeEnabled();
    await expect(page.getByRole("button", { name: "New map" })).toBeEnabled();
    await expect(page.getByText("A map starts from one point. Add what you know, and it branches from there.")).toBeVisible();
  });

  test("submitting an empty subject shows a validation message and does not create a map", async ({ page }) => {
    await page.goto("/learn/knowledge-map");
    await page.getByRole("button", { name: "New map" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Give the map a subject." })).toBeVisible();
    await expect(page.getByLabel("New map subject")).toBeFocused();
    await expect(page).toHaveURL(/\/learn\/knowledge-map(\?.*)?$/);
  });

  test("an example chip fills the subject field when the account has no maps", async ({ page }) => {
    await page.goto("/learn/knowledge-map");
    const emptyState = page.getByText("No knowledge maps yet. Start with a topic, or try one of these:");
    test.skip((await emptyState.count()) === 0, "account already has maps, so no example chips are shown");
    await page.getByRole("button", { name: "Photosynthesis", exact: true }).click();
    await expect(page.getByLabel("New map subject")).toHaveValue("Photosynthesis");
  });

  test("the 'When to use a map' guide expands and lists the related tools", async ({ page }) => {
    await page.goto("/learn/knowledge-map");
    await page.getByText("When to use a map").click();
    const guide = page.locator("details");
    await expect(guide.getByRole("link", { name: "Explainer" })).toHaveAttribute("href", "/chat/agents?agent=builtin-explain");
    await expect(guide.getByRole("link", { name: "How to Be 1%" })).toHaveAttribute("href", "/learn/how-to-be-1-percent");
    await expect(guide.getByRole("link", { name: "Topic of the Day" })).toHaveAttribute("href", "/learn/topic-of-the-day");
  });

  test("the sidebar entry for this page links to the page itself", async ({ page }) => {
    await page.goto("/learn/knowledge-map");
    await expect(page.getByRole("navigation", { name: "Learn pages" }).getByRole("link", { name: "Maps & Skills" })).toHaveAttribute(
      "href",
      "/learn/knowledge-map"
    );
  });

  test("the Skill Trees tab shows its content and a new-tree link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/knowledge-map?tool=skills");
    await expect(page.getByRole("tab", { name: "Skill Trees" })).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("link", { name: "New skill tree" }).or(page.getByText("No skill trees yet")).first()
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "New skill tree" })).toHaveAttribute("href", "/learn/skill-architect/new");
    await expectHealthy(page, problems);
  });

  test("the study-import dialog opens and closes without creating a map", async ({ page }) => {
    await page.goto("/learn/knowledge-map");
    await page.getByRole("button", { name: "Start from something you studied" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Start a map from your study" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
