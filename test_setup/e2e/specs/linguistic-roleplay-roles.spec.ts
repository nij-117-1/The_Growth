import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. Names carry a per-run suffix so reruns do not collide with saved personas.
const RUN = Date.now() % 100000;
const PROMPT = "You are my fake landlord. You are friendly but careful with money.\nGoal for the learner: ask for the heating to be repaired.";

/** Fills the manual persona form and saves it. Does not touch the AI draft controls. */
async function savePersona(page: Page, name: string, prompt: string): Promise<void> {
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Who is this character?").fill(prompt);
  await page.getByRole("button", { name: "Save persona" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Saved “${name}”.` })).toBeVisible();
}

/** Deletes a saved persona with the two-step confirm (first click arms it, second deletes). */
async function deletePersona(page: Page, name: string): Promise<void> {
  const item = page.getByRole("listitem").filter({ hasText: name });
  await item.getByRole("button", { name: `Delete ${name}` }).click();
  await item.getByRole("button", { name: `Confirm: delete ${name}` }).click();
  await expect(page.getByRole("status").filter({ hasText: `Deleted “${name}”.` })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(0);
}

test.describe("/linguistic/roleplay/roles", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e219");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/roleplay/roles");
    await expect(page.getByRole("heading", { level: 1, name: "My roleplay personas" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to Roleplay Chat" })).toHaveAttribute("href", "/linguistic/roleplay");
    await expectHealthy(page, problems);
  });

  test("shows the saved list and the new-persona form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/roleplay/roles");
    await expect(page.getByText(/^Saved personas/).first()).toBeVisible();
    await expect(page.locator("span", { hasText: /^New persona$/ })).toBeVisible();
    await expect(page.getByLabel("Let AI write it (optional)")).toBeEnabled();
    await expect(page.getByRole("button", { name: "Draft with AI", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("saves a new persona and lists it", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake landlord ${RUN}`;
    await page.goto("/linguistic/roleplay/roles");
    await savePersona(page, name, PROMPT);
    const item = page.getByRole("listitem").filter({ hasText: name });
    await expect(item).toBeVisible();
    await expect(item).toContainText("Goal: Ask for the heating to be repaired");
    await expect(page.getByText(`Edit “${name}”`, { exact: true })).toBeVisible();
    await deletePersona(page, name);
    await expectHealthy(page, problems);
  });

  test("edits a saved persona: name is locked, prompt changes", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake neighbour ${RUN}`;
    await page.goto("/linguistic/roleplay/roles");
    await savePersona(page, name, PROMPT);

    await page.getByRole("button", { name: `Edit ${name}` }).click();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(name);
    await expect(page.getByLabel("Name", { exact: true })).toHaveAttribute("readonly", "");
    await expect(page.getByRole("button", { name: "Save changes" })).toBeDisabled();

    await page.getByLabel("Who is this character?").fill("You are my fake neighbour. You are chatty and kind.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status").filter({ hasText: `Saved “${name}”.` })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: name })).toContainText("You are my fake neighbour");
    await deletePersona(page, name);
    await expectHealthy(page, problems);
  });

  test("delete needs a second click to confirm", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake interviewer ${RUN}`;
    await page.goto("/linguistic/roleplay/roles");
    await savePersona(page, name, "You are a fake strict job interviewer.");

    const item = page.getByRole("listitem").filter({ hasText: name });
    await item.getByRole("button", { name: `Delete ${name}` }).click();
    await expect(item.getByRole("button", { name: `Confirm: delete ${name}` })).toHaveText(/Delete for good\?/);
    await expect(item).toBeVisible();
    await item.getByRole("button", { name: `Confirm: delete ${name}` }).click();
    await expect(page.getByRole("status").filter({ hasText: `Deleted “${name}”.` })).toBeVisible();
    await expect(item).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a saved persona links to practise with it", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake waiter ${RUN}`;
    await page.goto("/linguistic/roleplay/roles");
    await savePersona(page, name, "You are a fake sleepy waiter.");
    // Only the link is checked. Clicking it opens Roleplay Chat, which can start a model conversation.
    await expect(page.getByRole("link", { name: `Practise with ${name}` })).toHaveAttribute(
      "href",
      `/linguistic/roleplay?persona=${encodeURIComponent(name.toLowerCase().replace(/ /g, "_"))}`,
    );
    await deletePersona(page, name);
    await expectHealthy(page, problems);
  });

  test("empty state shows when nothing is saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/roleplay/roles");
    const empty = page.getByText("No personas saved yet");
    const saved = await empty.count();
    test.skip(saved === 0, "this account already has saved personas; the empty state is not shown");
    await expect(page.getByText("Nothing is saved until you save it.")).toBeVisible();
    // The example ideas are AI drafts, labelled as such. They are not clicked here (they call the model).
    await expect(page.getByRole("button", { name: "Draft with AI: a strict job interviewer" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
