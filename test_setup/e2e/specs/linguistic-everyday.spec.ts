import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The seeded account has no chosen language pair. Without a pair the place detail (which calls
// the AI model on load) never mounts, so these tests cover the place list and the empty state only.
test.describe("/linguistic/everyday", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e203");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/everyday");
    await expect(page.getByRole("heading", { name: "Everyday Life", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("asks for a language pair before the tool can be used", async ({ page }) => {
    await page.goto("/linguistic/everyday");
    await expect(page.getByText("Choose a language pair before using this tool.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Choose a pair" })).toHaveAttribute("href", "/linguistic");
  });

  test("lists all twelve places in teaching order", async ({ page }) => {
    await page.goto("/linguistic/everyday");
    const places = page.getByRole("navigation", { name: "Places" }).getByRole("link", { name: /Learn to|You can/ });
    await expect(places).toHaveCount(12);
    const titles = await page.getByRole("navigation", { name: "Places" }).locator("li").allInnerTexts();
    expect(titles[0]).toContain("Meeting people");
    expect(titles[4]).toContain("Café and restaurant");
    expect(titles[11]).toContain("Emergencies");
  });

  test("shows progress through the places and a next stop to start with", async ({ page }) => {
    await page.goto("/linguistic/everyday");
    await expect(page.getByText("0 of 12 places practised")).toBeVisible();
    await expect(page.getByRole("link", { name: "Start with Meeting people" })).toHaveAttribute("href", "/linguistic/everyday?place=greetings");
  });

  test("the first-run prompt shows until a place is chosen, then the chosen place is marked current", async ({ page }) => {
    await page.goto("/linguistic/everyday");
    await expect(page.getByText("Choose a place from the list.")).toBeVisible();

    await page.getByRole("link", { name: /Café and restaurant/ }).click();
    await expect(page).toHaveURL(/\/linguistic\/everyday\?place=cafe/);
    await expect(page.getByRole("link", { name: /Café and restaurant/ })).toHaveAttribute("aria-current", "page");
  });

  test("the snap shortcut opens the Snap tool", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/everyday");
    await page.getByRole("link", { name: "Snap something here" }).click();
    await expect(page).toHaveURL(/\/linguistic\/snap/);
    await expectHealthy(page, problems);
  });
});
