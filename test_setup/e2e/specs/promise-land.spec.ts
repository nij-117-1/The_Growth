import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const uniqueText = (label: string) => `${label} ${Date.now()} ${Math.floor(Math.random() * 1e6)}`;

/** The list row that holds one goal or promise, found by its text. */
const rowFor = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Your list/ }).getByRole("listitem").filter({ hasText: text });

/** The add-field: a textbox labelled "Add a goal or promise". */
const addField = (page: Page) => page.getByRole("textbox", { name: "Add a goal or promise" });

async function addItem(page: Page, text: string, type: "Goal" | "Promise") {
  await addField(page).fill(text);
  if (type === "Promise") await page.locator("label").filter({ hasText: /^Promise$/ }).click();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(rowFor(page, text)).toBeVisible();
}

/** Two-tap delete: the row's trash icon, then the confirm button inside the same row. */
async function deleteItem(page: Page, text: string) {
  const row = rowFor(page, text);
  await row.getByRole("button", { name: `Delete “${text}”` }).click();
  await row.getByRole("button", { name: /^Delete “/ }).click();
  await expect(rowFor(page, text)).toHaveCount(0);
}

test.describe("/promise-land", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa129");
  });

  test("the old route redirects to Tasks > Promise Land and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/promise-land");
    await expect(page).toHaveURL(/\/tasks\/promise-land$/);
    await expect(page.getByRole("heading", { name: "Promise Land", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Draw from the hat" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adding a goal and a promise shows them in the list with their type", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/promise-land");

    const goal = uniqueText("Read two chapters");
    await addItem(page, goal, "Goal");
    await expect(rowFor(page, goal)).toContainText("Goal");
    await expect(page.getByRole("status").filter({ hasText: "Added" })).toBeAttached();
    await expect(addField(page)).toHaveValue("");

    const promise = uniqueText("Call my cousin");
    await addItem(page, promise, "Promise");
    await expect(rowFor(page, promise)).toContainText("Promise");

    await deleteItem(page, goal);
    await deleteItem(page, promise);
    await expectHealthy(page, problems);
  });

  test("the Goals and Promises filters show only that type", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/promise-land");

    const goal = uniqueText("Save for a bike");
    const promise = uniqueText("Water the fern");
    await addItem(page, goal, "Goal");
    await addItem(page, promise, "Promise");

    const filter = page.getByRole("group", { name: "Filter by type" });
    await filter.getByRole("button", { name: "Promises", exact: true }).click();
    await expect(rowFor(page, promise)).toBeVisible();
    await expect(rowFor(page, goal)).toHaveCount(0);

    await filter.getByRole("button", { name: "Goals", exact: true }).click();
    await expect(rowFor(page, goal)).toBeVisible();
    await expect(rowFor(page, promise)).toHaveCount(0);

    await filter.getByRole("button", { name: "All", exact: true }).click();
    await expect(rowFor(page, goal)).toBeVisible();
    await expect(rowFor(page, promise)).toBeVisible();

    await deleteItem(page, goal);
    await deleteItem(page, promise);
    await expectHealthy(page, problems);
  });

  test("Draw one picks an open item, and Mark done moves it to Done", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/promise-land");

    const text = uniqueText("Stretch every morning");
    await addItem(page, text, "Goal");

    // The draw is random across all open items, so skip until this test's item comes up.
    await page.getByRole("button", { name: "Draw one" }).click();
    const drawn = page.getByRole("status").filter({ has: page.getByRole("button", { name: "Mark done" }) });
    await expect(drawn).toBeVisible();
    for (let attempt = 0; attempt < 30 && !(await drawn.getByText(text).count()); attempt++) {
      const before = await drawn.innerText();
      await drawn.getByRole("button", { name: "Not this one" }).click();
      await expect(drawn).not.toHaveText(before);
    }
    await expect(drawn.getByText(text)).toBeVisible();
    await drawn.getByRole("button", { name: "Mark done" }).click();

    await page.getByText(/^Done \(\d+\)$/).click();
    await expect(rowFor(page, text)).toContainText("Done");
    await expect(rowFor(page, text).getByRole("button", { name: `Mark “${text}” as not done` })).toBeVisible();

    await rowFor(page, text).getByRole("button", { name: `Mark “${text}” as not done` }).click();
    await deleteItem(page, text);
    await expectHealthy(page, problems);
  });

  test("editing an item saves the new text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/promise-land");

    const text = uniqueText("Learn the bassline");
    const changed = uniqueText("Learn the drum fill");
    await addItem(page, text, "Goal");

    await rowFor(page, text).getByRole("button", { name: `Edit “${text}”` }).click();
    const editor = page.getByLabel(`Edit “${text}”`);
    await editor.getByLabel("What is it?").fill(changed);
    await editor.getByRole("button", { name: "Save changes" }).click();

    await expect(rowFor(page, changed)).toBeVisible();
    await expect(rowFor(page, text)).toHaveCount(0);

    await deleteItem(page, changed);
    await expectHealthy(page, problems);
  });

  test("Make a task opens the step dialog, which closes without saving", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/promise-land");

    const text = uniqueText("Run three times a week");
    await addItem(page, text, "Goal");

    await rowFor(page, text).getByRole("button", { name: `Make a task from “${text}”` }).click();
    const dialog = page.getByRole("dialog", { name: "Make a task" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Next step")).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Add to Today|Loading tasks/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    await deleteItem(page, text);
    await expectHealthy(page, problems);
  });

  test("with no goals or promises, the empty state is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/promise-land");
    // Clear this test account's items so the first-run state appears. Open the Done section first,
    // because rows inside a closed <details> are hidden.
    const doneSummary = page.getByText(/^Done \(\d+\)$/);
    if ((await doneSummary.count()) > 0) await doneSummary.click();
    const rows = page.getByRole("region", { name: /^Your list/ }).getByRole("listitem");
    while ((await rows.count()) > 0) {
      const before = await rows.count();
      const row = rows.first();
      await row.getByRole("button", { name: /^Delete “/ }).click();
      await row.getByRole("button", { name: /^Delete “/ }).click();
      await expect(rows).toHaveCount(before - 1);
    }
    await expect(page.getByRole("heading", { name: "Nothing here yet" })).toBeVisible();
    await expect(page.getByText("No open goals or promises. Add one to draw from it.")).toBeVisible();
    await expect(page.getByText("Examples only. Add your own above.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the progress strip shows the counts, and Mark done from the draw says what is left", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/promise-land");

    const text = uniqueText("Stretch every evening");
    await addItem(page, text, "Goal");

    const strip = page.getByRole("region", { name: "Your progress" });
    await expect(strip.getByText("Done this week")).toBeVisible();
    await expect(strip.getByText("Open", { exact: true })).toBeVisible();

    // Draw until this test's item comes up, then Mark done. The note names it and says what is left:
    // either a count ("One still in the hat") or, when nothing else is open, "Nothing else is open".
    await page.getByRole("button", { name: "Draw one" }).click();
    const hat = page.getByRole("region", { name: "Draw from the hat" });
    const drawn = page.getByRole("status").filter({ has: page.getByRole("button", { name: "Mark done" }) });
    for (let attempt = 0; attempt < 30 && !(await drawn.getByText(text).count()); attempt++) {
      const before = await drawn.innerText();
      await drawn.getByRole("button", { name: "Not this one" }).click();
      await expect(drawn).not.toHaveText(before);
    }
    await hat.getByRole("button", { name: "Mark done" }).click();
    await expect(hat.getByText(/^Marked “.+” done\./)).toBeVisible();
    await expect(hat.getByText(/still in the hat|Nothing else is open/)).toBeVisible();

    // Clean up: unmark the item in the Done section, then delete it.
    await page.getByText(/^Done \(\d+\)$/).click();
    await rowFor(page, text).getByRole("button", { name: `Mark “${text}” as not done` }).click();
    await deleteItem(page, text);
    await expectHealthy(page, problems);
  });
});
