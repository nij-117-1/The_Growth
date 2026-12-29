import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const TILES: Array<{ title: string; href: string }> = [
  { title: "Web Search", href: "/general/web-search" },
  { title: "Diagram", href: "/general/diagram" },
  { title: "Vision Converter", href: "/general/vision" },
  { title: "Charts", href: "/general/charts" },
  { title: "Markdown Viewer", href: "/general/markdown-viewer" },
  { title: "Live Transcription", href: "/general/live-transcription" },
  { title: "Text to Speech", href: "/general/text-to-speech" },
  { title: "AI Detector", href: "/general/ai-detector" },
  { title: "RSS Reader", href: "/general/rss/viewer" },
];

test.describe("/general", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e090");
  });

  test("the page loads, shows its heading, description and app count", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general");
    await expect(page.getByRole("heading", { name: "General", level: 1 })).toBeVisible();
    await expect(page.getByText("Search, diagrams, files and speech")).toBeVisible();
    await expect(page.getByText("9 apps", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the apps are grouped under Start here and Tools, with a tile for each app", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general");
    await expect(page.getByRole("heading", { name: "Start here", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tools", level: 2 })).toBeVisible();
    for (const tile of TILES) {
      await expect(page.getByRole("link", { name: new RegExp(tile.title) }).first()).toHaveAttribute("href", tile.href);
    }
    await expectHealthy(page, problems);
  });

  test("the Back to Overview link goes to the dashboard overview", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general");
    await page.getByRole("link", { name: "Back to Overview" }).click();
    await expect(page).toHaveURL(/\/dashboard\?view=overview/);
    await expectHealthy(page, problems);
  });

  test("opening Markdown Viewer from the tile, then typing shows the rendered preview", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general");
    await page.getByRole("link", { name: /Markdown Viewer/ }).first().click();
    await expect(page).toHaveURL(/\/general\/markdown-viewer/);
    await expect(page.getByRole("heading", { name: "Markdown Viewer" }).first()).toBeVisible();
    // Desktop width: the Editor and Preview panels sit side by side (the tab switch is phone-only).
    await page.getByLabel("Markdown source").fill("# Fake Garden Notes\n\n- Water the basil");
    const preview = page.getByRole("region", { name: "Preview" });
    await expect(preview.getByRole("heading", { name: "Fake Garden Notes" })).toBeVisible();
    await expect(preview.getByText("Water the basil")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the RSS Reader tile opens the viewer with its Viewer and Manager modes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general");
    await page.getByRole("link", { name: /RSS Reader/ }).first().click();
    await expect(page).toHaveURL(/\/general\/rss\/viewer/);
    const views = page.getByRole("navigation", { name: "RSS feed views" });
    await expect(views.getByRole("link", { name: "Viewer" })).toHaveAttribute("aria-current", "page");
    await expect(views.getByRole("link", { name: "Manager" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
