import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/[studio]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e066");
  });

  test("a studio page loads with its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/art");
    await expect(page.getByRole("heading", { level: 1, name: "Drawing and art" })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← All studios" })).toHaveAttribute("href", "/create/studio");
    await expectHealthy(page, problems);
  });

  test("today's drill is the main action and opens that studio's drill", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/art");
    await expect(page.getByRole("heading", { level: 2, name: /^Today's drill/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Start today's drill" })).toHaveAttribute("href", "/gym/x/studio-art-drill");
    await page.getByRole("link", { name: "Start today's drill" }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-art-drill$/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the studio's own tools are listed and a browser tool opens", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/art");
    const own = page.getByRole("region", { name: "Drawing and art tools" });
    await expect(own.getByRole("link", { name: /^Colour trainer/ })).toBeVisible();
    await expect(own.getByRole("link", { name: /^Figure drawing timer/ })).toBeVisible();
    await own.getByRole("link", { name: /^Colour trainer/ }).click();
    await expect(page).toHaveURL(/\/create\/studio\/colour-trainer$/);
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed and one opens", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/art");
    const common = page.getByRole("region", { name: "Also for any craft" });
    await expect(common).toBeVisible();
    for (const [title, id] of [
      ["Learn a technique", "learn"],
      ["Daily drill", "drill"],
      ["Study a master", "master"],
      ["Make a project", "project"],
      ["Get feedback", "feedback"],
    ] as const) {
      await expect(common.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-art-${id}`);
    }
    await common.getByRole("link", { name: /^Daily drill/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-art-drill$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("related tools in other areas are linked (not opened: they use AI)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/art");
    const related = page.getByRole("region", { name: "Elsewhere in the app" });
    await expect(related).toBeVisible();
    await expect(related.getByRole("link", { name: /^Visual Feedback/ })).toHaveAttribute("href", "/create/visual-feedback");
    await expect(related.getByRole("link", { name: /^Observation Trainer/ })).toHaveAttribute("href", "/think/observation-trainer");
    await expectHealthy(page, problems);
  });

  test("any other field: type a field and it is kept after reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/any");
    await expect(page.getByRole("heading", { level: 1, name: "Your field" })).toBeVisible();
    const field = page.getByRole("textbox", { name: "Your field", exact: true });
    await expect(field).toHaveValue("");
    await field.fill("Pottery");
    await expect(field).toHaveValue("Pottery");
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Your field", exact: true })).toHaveValue("Pottery");
    await expect(page.getByRole("heading", { level: 2, name: "Five tools for your field" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown studio shows the app's not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/no-such-studio");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Drawing and art" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  // The HTTP status is still 200 here: the authenticated loading.tsx streams the page before notFound()
  // runs, so Next.js sends 200 and adds noindex (documented in Next's notFound guide). The status is an
  // open decision in the 051 report, so this test checks the noindex tag that keeps the URL out of search.
  test("an unknown studio is marked noindex", async ({ page }) => {
    await page.goto("/create/studio/no-such-studio");
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
  });
});
