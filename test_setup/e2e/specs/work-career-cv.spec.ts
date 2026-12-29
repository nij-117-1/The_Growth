import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/work/career/cv", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e352");
  });

  test("the page loads, shows its heading and the career tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career/cv");
    await expect(page.getByRole("heading", { name: "My CV", level: 1 })).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Career" });
    await expect(nav.getByRole("link", { name: "My CV" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Job-ready board" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Choose a skill" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the career tabs move between the job board, CV and skill chooser", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career/cv");
    const nav = page.getByRole("navigation", { name: "Career" });
    await nav.getByRole("link", { name: "Choose a skill" }).click();
    await expect(page).toHaveURL(/\/work\/career\/choose/);
    await page.getByRole("navigation", { name: "Career" }).getByRole("link", { name: "My CV" }).click();
    await expect(page).toHaveURL(/\/work\/career\/cv$/);
    await expect(page.getByRole("heading", { name: "My CV", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing in the form updates the CV preview", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career/cv");
    await page.getByLabel("Name").fill("Alex Example");
    await page.getByLabel("Two or three lines about you").fill("Warehouse worker who likes organising stock.");
    const preview = page.getByRole("region", { name: "CV preview" });
    await expect(preview).toContainText("# Alex Example");
    await expect(preview).toContainText("Warehouse worker who likes organising stock.");
    await expectHealthy(page, problems);
  });

  test("saving the CV keeps the typed name after a reload", async ({ page }) => {
    const problems = watchPage(page);
    const name = "Sam Sample E2E";
    await page.goto("/work/career/cv");
    await page.getByLabel("Name").fill(name);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    await page.reload();
    await expect(page.getByLabel("Name")).toHaveValue(name);
    await expectHealthy(page, problems);
  });

  test("the empty evidence state and the Copy and Download controls are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career/cv");
    const work = page.getByRole("group", { name: "Work you can show" });
    await expect(work).toBeVisible();
    await expect(work.getByText(/Add entries in Get known, or mark a milestone achieved/)).toBeVisible();
    const preview = page.getByRole("region", { name: "CV preview" });
    await expect(preview.getByRole("button", { name: "Copy" })).toBeEnabled();
    await expect(preview.getByRole("button", { name: "Download" })).toBeEnabled();
    await expect(preview).toContainText("No AI");
    await expectHealthy(page, problems);
  });
});
