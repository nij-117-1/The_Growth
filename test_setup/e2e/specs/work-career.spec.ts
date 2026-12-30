import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/work/career", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa095");
  });

  test("the page loads and shows its heading, tabs and side panels", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career");
    await expect(page.getByRole("heading", { level: 1, name: "Job-ready board" })).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "Career" });
    await expect(tabs.getByRole("link", { name: "Job-ready board" })).toHaveAttribute("aria-current", "page");
    await expect(tabs.getByRole("link", { name: "My CV" })).toBeVisible();
    await expect(tabs.getByRole("link", { name: "Choose a skill" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Next step" })).toBeVisible();
    await expect(page.getByText(/things left to do/)).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Practise" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Away from the screen" })).toBeVisible();
    await expect(page.getByText("Only your account can see it.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the job and application sections are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career");
    await expect(page.getByRole("heading", { level: 2, name: "Jobs I am getting ready for" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Job title" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Applications" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add an application" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Applications by stage" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the next step has a link that goes somewhere real", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career");
    const next = page.locator("section", { has: page.getByRole("heading", { level: 2, name: "Next step" }) });
    await expect(next.getByRole("link").first()).toHaveAttribute("href", /^(#|\/)/);
    await expectHealthy(page, problems);
  });

  test("adding a job, a skill and an application shows them on the page, then removes them", async ({ page }) => {
    const problems = watchPage(page);
    const job = "E2E fake job Office helper";
    const skill = "E2E fake skill Spreadsheets";
    const company = "E2E Fake Company";
    await page.goto("/work/career");

    // Clear fake data left by an earlier run so the checks below see one copy.
    const appSummary = page.locator("summary", { hasText: `${job} at ${company}` });
    for (let i = 0; i < 5 && (await appSummary.count()) > 0; i++) {
      const before = await appSummary.count();
      await appSummary.first().click();
      await appSummary.first().locator("xpath=..").getByRole("button", { name: "Delete", exact: true }).click();
      await page.getByRole("button", { name: `Tap again to delete ${job} at ${company}` }).click();
      await expect.poll(() => appSummary.count()).toBe(before - 1);
    }
    const oldCards = page.locator("div.rounded-xl", { has: page.getByRole("heading", { level: 3, name: job }) });
    for (let i = 0; i < 5 && (await oldCards.count()) > 0; i++) {
      const before = await oldCards.count();
      await oldCards.first().getByRole("button", { name: "Delete this job" }).click();
      await oldCards.first().getByRole("button", { name: /^Tap again to delete/ }).click();
      await expect.poll(() => oldCards.count()).toBe(before - 1);
    }

    // Add a job.
    await page.getByRole("textbox", { name: "Job title" }).fill(job);
    await page.getByRole("button", { name: "Add job" }).click();
    const card = page.locator("div.rounded-xl", { has: page.getByRole("heading", { level: 3, name: job }) });
    await expect(card).toBeVisible();

    // Add a skill to that job.
    await card.getByRole("textbox", { name: "Add a skill" }).fill(skill);
    await card.getByRole("button", { name: "Add", exact: true }).click();
    await expect(card.getByText(skill, { exact: true })).toBeVisible();
    await expect(card.getByRole("combobox", { name: `Where you are with ${skill}` })).toBeVisible();
    await expect(card.getByRole("link", { name: "Practise with" })).toBeVisible();

    // Add an application. The form closes on save, so the list item is the proof.
    await page.getByRole("button", { name: "Add an application" }).click();
    const form = page.locator("form", { has: page.getByRole("button", { name: "Save", exact: true }) }).first();
    await form.getByLabel("Job", { exact: true }).fill(job);
    await form.getByLabel("Company", { exact: true }).fill(company);
    await form.getByRole("button", { name: "Save", exact: true }).click();
    const summary = page.locator("summary", { hasText: `${job} at ${company}` }).first();
    await expect(summary).toBeVisible();

    // Clean up with the two-tap deletes.
    await summary.click();
    await summary.locator("xpath=..").getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("button", { name: `Tap again to delete ${job} at ${company}` }).click();
    await expect(page.locator("summary", { hasText: `${job} at ${company}` })).toHaveCount(0);
    await card.getByRole("button", { name: "Delete this job" }).click();
    await card.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.getByRole("heading", { level: 3, name: job })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the job advert helper is visible and enabled but not run", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career");
    await page.getByRole("textbox", { name: "Job title" }).fill("E2E fake job Advert check");
    await page.getByRole("button", { name: "Add job" }).click();
    const card = page.locator("div.rounded-xl", { has: page.getByRole("heading", { level: 3, name: "E2E fake job Advert check" }) });
    await card.getByText("Get skills from a job advert").click();
    await expect(card.getByRole("textbox", { name: "Job advert" })).toBeVisible();
    await expect(card.getByText("The advert is sent to the AI model", { exact: false })).toBeVisible();
    await expect(card.getByRole("button", { name: "Find the skills" })).toBeEnabled();
    // Not clicked: it sends the advert to an AI model.
    await card.getByRole("button", { name: "Delete this job" }).click();
    await card.getByRole("button", { name: /Tap again to delete/ }).click();
    await expectHealthy(page, problems);
  });

  test("the My CV tab opens the CV page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career");
    await page.getByRole("navigation", { name: "Career" }).getByRole("link", { name: "My CV" }).click();
    await expect(page).toHaveURL(/\/work\/career\/cv/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1, name: "My CV" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
