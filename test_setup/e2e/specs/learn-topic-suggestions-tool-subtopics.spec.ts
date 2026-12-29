import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/learn/topic-suggestions?tool=subtopics";

test.describe("/learn/topic-suggestions?tool=subtopics", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e199");
  });

  test("the deep link opens the Break down a topic tab with its form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Next Topics", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Break down a topic" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Break down a topic", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Topic to break down (optional)")).toBeVisible();
    // The notes field sits behind the collapsed "More options" disclosure.
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByLabel("What you know so far (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("clicking the tab from What next? moves to ?tool=subtopics", async ({ page }) => {
    await page.goto("/learn/topic-suggestions");
    await page.getByRole("tab", { name: "Break down a topic" }).click();
    await expect(page).toHaveURL(/\?tool=subtopics$/);
    await expect(page.getByLabel("Topic to break down (optional)")).toBeVisible();
  });

  test("typing a topic enables Suggest subtopics, and the level menu offers three levels", async ({ page }) => {
    await page.goto(ROUTE);
    // Not exercised: "Suggest subtopics" calls an AI model. Only its enabled state is checked.
    const suggest = page.getByRole("button", { name: "Suggest subtopics" });
    await page.getByLabel("Topic to break down (optional)").fill("Fake Garden Robotics");
    await expect(suggest).toBeEnabled();

    await page.getByRole("combobox", { name: "Level" }).click();
    for (const label of ["Beginner", "Intermediate", "Advanced"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.getByRole("option", { name: "Advanced", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Level" })).toContainText("Advanced");
  });

  test("a topic passed in the URL fills the field", async ({ page }) => {
    await page.goto("/learn/topic-suggestions?tool=subtopics&topic=Fake%20Pottery%20Glazes");
    await expect(page.getByLabel("Topic to break down (optional)")).toHaveValue("Fake Pottery Glazes");
  });

  test("Reset asks first, then clears the typed topic", async ({ page }) => {
    await page.goto(ROUTE);
    const topic = page.getByLabel("Topic to break down (optional)");
    await topic.fill("Fake Kite Design");
    await expect(topic).toHaveValue("Fake Kite Design");

    await page.getByRole("button", { name: "Reset form and results" }).click();
    await expect(page.getByRole("button", { name: "Reset form and results?" })).toBeVisible();
    await page.getByRole("button", { name: "Reset form and results?" }).click();
    await expect(topic).toHaveValue("");
  });

  test("the roadmap section shows either finished items or the empty message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Finished in your roadmaps" })).toBeVisible();
    const empty = page.getByText("Nothing is marked done yet.", { exact: false });
    const pick = page.getByText("Choose a master subject on the Learn page.", { exact: false });
    const items = page.getByRole("heading", { name: "Finished in your roadmaps" }).locator("xpath=following-sibling::*");
    await expect(empty.or(pick).or(items.first())).toBeVisible();
    await expectHealthy(page, problems);
  });
});
