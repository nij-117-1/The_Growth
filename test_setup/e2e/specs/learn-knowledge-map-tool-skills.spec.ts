import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /learn/knowledge-map?tool=skills opens the Skill Trees tab. Generating a tree calls an AI model,
// so these tests never click "Generate Skill Tree" and never delete a tree. They check the tab,
// the list, the empty state, the link to the create form and the delete dialog (cancelled).
test.describe("/learn/knowledge-map?tool=skills", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e174");
  });

  test("the page loads on the Skill Trees tab with its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/knowledge-map?tool=skills");
    await expect(page.getByRole("heading", { name: "Maps & Skills" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Skill Trees" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Knowledge Maps" })).toHaveAttribute("aria-selected", "false");
    await expectHealthy(page, problems);
  });

  test("the Skill Trees tab shows its intro text and either trees or the empty state", async ({ page }) => {
    await page.goto("/learn/knowledge-map?tool=skills");
    await expect(
      page.getByText("Know what to learn next: a topic broken into its core skills, level by level, with a way to prove each one.")
    ).toBeVisible();
    const emptyState = page.getByText("No skill trees yet", { exact: true });
    const cards = page.getByRole("link", { name: "Open skill tree" });
    await expect(emptyState.or(cards.first())).toBeVisible();
  });

  test("the empty state explains what a skill tree is and links to create one", async ({ page }) => {
    await page.goto("/learn/knowledge-map?tool=skills");
    const emptyState = page.getByText("No skill trees yet", { exact: true });
    test.skip((await emptyState.count()) === 0, "account already has skill trees, so the empty state is not shown");
    await expect(
      page.getByText("Create your first skill tree for any topic, such as Docker, React, or Public Speaking, to see the level-by-level breakdown.")
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "New skill tree" })).toBeVisible();
  });

  test("switching tabs updates the ?tool= address and shows each tab's content", async ({ page }) => {
    await page.goto("/learn/knowledge-map");
    await expect(page.getByRole("tab", { name: "Knowledge Maps" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("New map subject")).toBeVisible();

    await page.getByRole("tab", { name: "Skill Trees" }).click();
    await expect(page).toHaveURL(/[?&]tool=skills/);
    await expect(page.getByRole("tab", { name: "Skill Trees" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("link", { name: "New skill tree" })).toBeVisible();
    await expect(page.getByLabel("New map subject")).toHaveCount(0);

    await page.getByRole("tab", { name: "Knowledge Maps" }).click();
    await expect(page).toHaveURL(/[?&]tool=maps/);
    await expect(page.getByLabel("New map subject")).toBeVisible();
  });

  test("an unknown ?tool= value falls back to the Knowledge Maps tab", async ({ page }) => {
    await page.goto("/learn/knowledge-map?tool=does-not-exist");
    await expect(page.getByRole("tab", { name: "Knowledge Maps" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("New map subject")).toBeVisible();
  });

  test("New skill tree opens the create form, which is ready but not submitted, and links back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/knowledge-map?tool=skills");
    await page.getByRole("link", { name: "New skill tree" }).click();
    await expect(page).toHaveURL(/\/learn\/skill-architect\/new/);
    await expect(page.getByRole("heading", { name: "New skill tree" })).toBeVisible();
    await expect(page.getByLabel("What do you want to get good at?")).toBeEnabled();
    // Not clicked: this button sends the topic to an AI model.
    await expect(page.getByRole("button", { name: "Generate Skill Tree" })).toBeEnabled();
    await expectHealthy(page, problems);

    await page.getByRole("link", { name: "Back to skill trees" }).click();
    await expect(page).toHaveURL(/\/learn\/knowledge-map\?tool=skills/);
    await expect(page.getByRole("tab", { name: "Skill Trees" })).toHaveAttribute("aria-selected", "true");
  });

  test("the delete dialog opens for a tree and can be cancelled without deleting it", async ({ page }) => {
    await page.goto("/learn/knowledge-map?tool=skills");
    const deleteButtons = page.getByRole("button", { name: /^Delete skill tree / });
    test.skip((await deleteButtons.count()) === 0, "account has no skill trees to delete");
    const firstLabel = await deleteButtons.first().getAttribute("aria-label");
    const topic = firstLabel!.replace("Delete skill tree ", "");
    const cardsBefore = await page.getByRole("link", { name: "Open skill tree" }).count();

    await deleteButtons.first().click();
    await expect(page.getByRole("alertdialog").getByRole("heading", { name: "Delete this skill tree?" })).toBeVisible();
    await expect(page.getByRole("alertdialog")).toContainText(topic);
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Open skill tree" })).toHaveCount(cardsBefore);
  });
});
