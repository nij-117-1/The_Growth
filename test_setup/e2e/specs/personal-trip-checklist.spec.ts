import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const FIXED_ITEMS = 17; // 4 documents + 3 money + 3 getting there + 4 health and safety + 3 if something goes wrong
const PASSPORT = "Passport or ID is valid for the whole trip and meets the entry rules";
const VISA = "Visa or entry permit checked on an official government site";

/** Clears ticks (via reset) and removes any fake own items left by earlier runs, so each test starts from 0 of 17. */
async function clearTrip(page: Page): Promise<void> {
  await page.goto("/personal/trip-checklist");
  await expect(page.getByRole("heading", { level: 1, name: "Trip checklist" })).toBeVisible();
  const deletes = page.getByRole("button", { name: "Delete", exact: true });
  while ((await deletes.count()) > 0) {
    const before = await deletes.count();
    await deletes.first().click();
    await page.getByRole("button", { name: "Tap again to delete this item" }).first().click();
    await expect(deletes).toHaveCount(before - 1);
  }
  await page.getByRole("button", { name: "Start a new trip" }).click();
  await page.getByRole("button", { name: "Tap again to untick everything" }).click();
  await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^0 of ${FIXED_ITEMS} ready`));
}

test.describe("/personal/trip-checklist", () => {
  test.beforeEach(async ({ page }) => {
    // qa132 is the QA fake account for this app (the old shared account e2e268 was not on the QA server).
    await signIn(page, "qa132");
  });

  test("the page loads and shows its heading, the progress line and the five sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/trip-checklist");
    await expect(page.getByRole("heading", { level: 1, name: "Trip checklist" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toBeVisible();
    for (const name of ["Documents", "Money", "Getting there", "Health and safety", "If something goes wrong", "Your own items"]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("first-run state shows the empty own-items hint and the add form is disabled until text is typed", async ({ page }) => {
    const problems = watchPage(page);
    await clearTrip(page);
    await expect(page.getByText("Nothing added yet.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add", exact: true })).toBeDisabled();
    await expect(page.getByRole("checkbox", { name: PASSPORT })).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("ticking an item updates the progress line and survives a reload", async ({ page }) => {
    const problems = watchPage(page);
    await clearTrip(page);
    await page.getByRole("checkbox", { name: VISA }).click();
    await expect(page.getByRole("checkbox", { name: VISA })).toBeChecked();
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^1 of ${FIXED_ITEMS} ready`));
    await page.reload();
    await expect(page.getByRole("checkbox", { name: VISA })).toBeChecked();
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^1 of ${FIXED_ITEMS} ready`));
    await expectHealthy(page, problems);
  });

  test("adding a fake own item lists it, counts it, and deleting it needs a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await clearTrip(page);
    await page.getByRole("textbox", { name: "New item" }).fill("Fake plug adapter");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    const item = page.getByRole("checkbox", { name: "Fake plug adapter", exact: true });
    await expect(item).toBeVisible();
    await expect(page.getByRole("textbox", { name: "New item" })).toHaveValue("");
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^0 of ${FIXED_ITEMS + 1} ready`));
    const row = page.locator("div").filter({ has: item }).filter({ has: page.getByRole("button", { name: /^(Delete|Tap again to delete this item)$/ }) }).last();
    await row.getByRole("button", { name: /^(Delete|Tap again to delete this item)$/ }).click();
    await expect(row.getByRole("button", { name: "Tap again to delete this item" })).toBeVisible();
    await expect(item).toBeVisible();
    await row.getByRole("button", { name: /^Tap again to delete this item$/ }).click();
    await expect(item).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^0 of ${FIXED_ITEMS} ready`));
    await expectHealthy(page, problems);
  });

  test("Start a new trip unticks everything and keeps your own items", async ({ page }) => {
    const problems = watchPage(page);
    await clearTrip(page);
    await page.getByRole("textbox", { name: "New item" }).fill("Fake charger cable");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("checkbox", { name: "Fake charger cable", exact: true })).toBeVisible();
    await page.getByRole("checkbox", { name: PASSPORT }).click();
    await expect(page.getByRole("checkbox", { name: PASSPORT })).toBeChecked();
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^1 of ${FIXED_ITEMS + 1} ready`));
    await page.getByRole("button", { name: "Start a new trip" }).click();
    await expect(page.getByRole("button", { name: "Tap again to untick everything" })).toBeVisible();
    await page.getByRole("button", { name: "Tap again to untick everything" }).click();
    await expect(page.getByRole("checkbox", { name: PASSPORT })).not.toBeChecked();
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^0 of ${FIXED_ITEMS + 1} ready`));
    await expect(page.getByRole("checkbox", { name: "Fake charger cable", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Next up marks the first item done, and the section count and bar follow", async ({ page }) => {
    const problems = watchPage(page);
    await clearTrip(page);
    await expect(page.getByRole("region", { name: "Next step" })).toContainText(PASSPORT);
    await page.getByRole("button", { name: "Mark done" }).click();
    await expect(page.getByRole("checkbox", { name: PASSPORT })).toBeChecked();
    await expect(page.getByRole("region", { name: "Next step" })).toContainText(VISA);
    await expect(page.getByRole("status").filter({ hasText: "ready." })).toHaveText(new RegExp(`^1 of ${FIXED_ITEMS} ready`));
    await expect(page.getByRole("progressbar", { name: "Trip checklist progress" })).toHaveAttribute("aria-valuenow", "1");
    await expect(page.getByRole("heading", { level: 2, name: "Documents" }).locator("..")).toContainText("1 of 4");
    await clearTrip(page);
    await expectHealthy(page, problems);
  });

  test("the roleplay link is offered, and the lost-luggage practice button is shown without being opened", async ({ page }) => {
    const problems = watchPage(page);
    await clearTrip(page);
    // Not clicked: the target is a practice tool that talks to a model.
    await expect(page.getByRole("link", { name: "Practise lost luggage and check-in talk" })).toHaveAttribute("href", "/linguistic/roleplay");
    await expect(page.getByRole("button", { name: "Start a new trip" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
