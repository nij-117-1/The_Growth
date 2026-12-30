import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Scope lookups to the page itself: the app sidebar repeats some of the same labels.
const move = (page: Page) => page.locator("#move");
const main = (page: Page) => page.locator("main");

test.describe("/personal/body", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e240");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    await expect(page.getByRole("heading", { name: "Body", exact: true })).toBeVisible();
    await expect(page.getByText("Sleep, movement and food, one small step at a time.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the next step and sleep, water, movement and check cards", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    await expect(page.getByRole("heading", { name: "For today" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Start" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sleep", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Water and food" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Movement, last 7 days" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "5 minute check" })).toBeVisible();
    // Empty or first-run state: depends on the seeded data, so accept either wording.
    await expect(
      page.getByText(/Last night is not logged yet\.|Last night: .* hours\./),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adding a glass of water updates the count", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    const count = page.getByRole("status").filter({ hasText: /glass/ });
    await expect(count).toBeVisible();
    const before = Number((await count.innerText()).match(/^(\d+)/)?.[1] ?? "0");
    await page.getByRole("button", { name: "Add one glass" }).click();
    await expect(count).toHaveText(new RegExp(`^${before + 1} glass`));
    await page.getByRole("button", { name: "Remove one glass" }).click();
    await expect(count).toHaveText(new RegExp(`^${before} glass`));
    await expectHealthy(page, problems);
  });

  test("a food habit toggles its pressed state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    const habit = page.getByRole("button", { name: "Vegetables or fruit at two meals" });
    const wasPressed = (await habit.getAttribute("aria-pressed")) === "true";
    await habit.click();
    await expect(habit).toHaveAttribute("aria-pressed", wasPressed ? "false" : "true");
    await habit.click();
    await expect(habit).toHaveAttribute("aria-pressed", wasPressed ? "true" : "false");
    await expectHealthy(page, problems);
  });

  test("logging a walk adds it to the recent entries", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    await move(page).getByLabel("What").selectOption("walk");
    await move(page).getByLabel("Minutes").fill("20");
    await move(page).getByRole("button", { name: "Add", exact: true }).click();
    await move(page).getByText("Recent entries").click();
    await expect(page.getByText(/: Walk, 20 min$/).first()).toBeVisible();
    await expect(move(page).getByLabel("Minutes")).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("strength entries ask for an exercise, sets and reps", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    await move(page).getByLabel("What").selectOption("strength");
    await expect(move(page).getByLabel("Exercise")).toBeVisible();
    await expect(move(page).getByLabel("Sets")).toBeVisible();
    await expect(move(page).getByLabel("Reps")).toBeVisible();
    await move(page).getByLabel("Minutes").fill("15");
    await move(page).getByLabel("Exercise").fill("Wall push-up");
    await move(page).getByLabel("Sets").fill("3");
    await move(page).getByLabel("Reps").fill("8");
    await move(page).getByRole("button", { name: "Add", exact: true }).click();
    await move(page).getByText("Recent entries").click();
    await expect(page.getByText(/Wall push-up, 15 min, 3 × 8/).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the age group changes the movement guidance, and links lead to their pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    const age = page.getByLabel("Age group");
    await age.selectOption("teen");
    await expect(page.getByText(/WHO: about 60 active minutes a day/)).toBeVisible();
    await age.selectOption("adult");
    await expect(page.getByText(/WHO: at least 150 moderate minutes a week/)).toBeVisible();
    await expect(main(page).getByRole("link", { name: "Timers", exact: true })).toHaveAttribute("href", "/personal/body/timer");
    await expect(main(page).getByRole("link", { name: "Food diary (calories are optional)" })).toHaveAttribute("href", "/personal/food-diary");
    await expect(page.locator("section", { hasText: "Daily care and your data" }).getByRole("link", { name: "Reminders" })).toHaveAttribute("href", "/tools/reminders");
    await expect(page.locator("section", { hasText: "Daily care and your data" }).getByRole("link", { name: "How you feel today" })).toHaveAttribute("href", "/path/recovery");
    await expectHealthy(page, problems);
  });

  test("the 5 minute check opens its six questions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    await page.getByRole("button", { name: /Start the check|Do the check again/ }).click();
    await expect(page.getByLabel(/Wall or floor push-ups with good form/)).toBeVisible();
    await expect(page.getByLabel(/Stand up from a chair in 30 seconds/)).toBeVisible();
    await expect(page.getByLabel(/Brisk walk before you need to stop/)).toBeVisible();
    await expect(page.getByLabel(/Toe reach, sitting or standing/)).toBeVisible();
    await expect(page.getByLabel(/Arms overhead against a wall/)).toBeVisible();
    await expect(page.getByLabel(/Deep squat hold/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save the check" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the today row and the last 7 days strip show progress", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/body");
    const today = page.getByRole("navigation", { name: "Today so far" });
    await expect(today.getByRole("link", { name: /^Sleep/ })).toHaveAttribute("href", "#sleep");
    await expect(today.getByRole("link", { name: /^Movement/ })).toHaveAttribute("href", "#move");
    const week = page.locator("section", { has: page.getByRole("heading", { name: "Your last 7 days" }) });
    await expect(week.locator("li")).toHaveCount(7);
    await expect(week.locator("li").last()).toHaveAttribute("aria-current", "date");
    await expectHealthy(page, problems);
  });
});
