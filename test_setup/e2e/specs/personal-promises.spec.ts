import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const uniqueText = (label: string) => `${label} ${Date.now()} ${Math.floor(Math.random() * 1e6)}`;

/** The list item that holds one promise, found by its text. */
const itemFor = (page: Page, text: string) => page.getByRole("listitem").filter({ hasText: text });

/** Deletes a promise with the two-tap confirm. */
async function deletePromise(page: Page, text: string) {
  const item = itemFor(page, text);
  await item.getByRole("button", { name: /^Delete/ }).click();
  await item.getByRole("button", { name: "Tap again to delete" }).click();
  await expect(itemFor(page, text)).toHaveCount(0);
}

async function addPromise(page: Page, text: string) {
  await page.getByLabel("New promise").fill(text);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(itemFor(page, text)).toBeVisible();
}

test.describe("/personal/promises", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e265");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/promises");
    await expect(page.getByRole("heading", { name: "Promises I made" })).toBeVisible();
    await expect(page.getByLabel("New promise")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Add is disabled until text is typed, then saves a new open promise", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/promises");
    const add = page.getByRole("button", { name: "Add", exact: true });
    await expect(add).toBeDisabled();

    const text = uniqueText("Send the notes");
    await page.getByLabel("New promise").fill(text);
    await expect(add).toBeEnabled();
    await add.click();

    const item = itemFor(page, text);
    await expect(item).toBeVisible();
    await expect(item).toContainText(/Made .+\./);
    await expect(item).toContainText("Open.");
    await expect(page.getByRole("status")).toHaveText("Added.");
    await expect(page.getByLabel("New promise")).toHaveValue("");

    await deletePromise(page, text);
    await expectHealthy(page, problems);
  });

  test("Kept it marks a promise as kept", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/promises");
    const text = uniqueText("Call Gran on Sunday");
    await addPromise(page, text);

    await itemFor(page, text).getByRole("button", { name: "Kept it" }).click();
    await expect(itemFor(page, text)).toContainText("Kept.");
    await expect(page.getByRole("status")).toHaveText("Marked as kept.");
    await expect(itemFor(page, text).getByRole("button", { name: "Kept it" })).toHaveCount(0);

    await deletePromise(page, text);
    await expectHealthy(page, problems);
  });

  test("Could not keep it shows Not kept and an apology link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/promises");
    const text = uniqueText("Send Sam the draft");
    await addPromise(page, text);

    await itemFor(page, text).getByRole("button", { name: "Could not keep it" }).click();
    await expect(itemFor(page, text)).toContainText("Not kept.");
    await expect(page.getByRole("status")).toHaveText("Noted.");
    const apology = itemFor(page, text).getByRole("link", { name: "Practise an apology" });
    await expect(apology).toBeVisible();
    await expect(apology).toHaveAttribute("href", "/personal/feel");

    await deletePromise(page, text);
    await expectHealthy(page, problems);
  });

  test("Delete needs a second tap and removes the promise", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/promises");
    const text = uniqueText("Water the plants");
    await addPromise(page, text);

    const item = itemFor(page, text);
    await item.getByRole("button", { name: /^Delete/ }).click();
    await expect(item.getByRole("button", { name: "Tap again to delete" })).toBeVisible();
    await item.getByRole("button", { name: "Tap again to delete" }).click();
    await expect(itemFor(page, text)).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("Deleted.");
    await expectHealthy(page, problems);
  });

  test("with no promises, the empty state is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/promises");
    // Clear this test account's promises so the first-run state appears.
    const promiseItems = page.getByRole("listitem").filter({ hasText: /Made .+\./ });
    while ((await promiseItems.count()) > 0) {
      const before = await promiseItems.count();
      const first = promiseItems.first();
      await first.getByRole("button", { name: /^Delete/ }).click();
      await first.getByRole("button", { name: "Tap again to delete" }).click();
      await expect(promiseItems).toHaveCount(before - 1);
    }
    await expect(page.getByText("Nothing yet.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
