import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. Results saved here belong to the fake account e2e077 and contain no real person's data.
// The music page never calls an AI model. Its only write is the "I did it" button, which logs a practice step.

test.describe("/create/studio/music", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e077");
  });

  test("the page loads and shows its heading, intro and tool sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/music");
    await expect(page.getByRole("heading", { name: "Music", level: 1, exact: true })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Music tools", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Elsewhere in the app", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Also for any craft", level: 2 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first run: today's plan starts at week 1 with its three steps and no load error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/music");
    const today = page.getByRole("region", { name: "Today, about 10 minutes" });
    await expect(today).toBeVisible();
    // Four weeks in the starter path. The list is ordered, so week 1 is the first item.
    const weeks = today.getByRole("list").first().getByRole("listitem");
    await expect(weeks).toHaveCount(4);
    await expect(weeks.first()).toContainText("Week 1: Higher, lower and a steady beat");
    // Three steps for today: ear, rhythm, and sing or play.
    await expect(today.getByRole("link", { name: "Open Ear" })).toHaveAttribute("href", /\/create\/studio\/ear-trainer\?mode=/);
    await expect(today.getByRole("link", { name: "Open Rhythm" })).toHaveAttribute("href", /\/create\/studio\/rhythm-trainer\?level=/);
    await expect(today.getByRole("link", { name: "Open Sing or play" })).toHaveAttribute("href", "/create/studio/recorder");
    await expect(page.getByText("Your history could not be loaded", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the five music browser tools and three music exercises link to their pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/music");
    const section = page.getByRole("region", { name: "Music tools" });
    const tools = [
      { name: /^Ear trainer/, href: "/create/studio/ear-trainer" },
      { name: /^Rhythm trainer/, href: "/create/studio/rhythm-trainer" },
      { name: /^Metronome/, href: "/create/studio/metronome" },
      { name: /^Chord and tune player/, href: "/create/studio/chord-player" },
      { name: /^Record and listen/, href: "/create/studio/recorder" },
      { name: /^Melody and chord builder/, href: "/gym/x/studio-music-melody" },
      { name: /^Songwriting/, href: "/gym/x/studio-music-songwriting" },
      { name: /^Practice feedback/, href: "/gym/x/studio-music-practice" },
    ];
    for (const tool of tools) {
      await expect(section.getByRole("link", { name: tool.name })).toHaveAttribute("href", tool.href);
    }
    await expectHealthy(page, problems);
  });

  test("the elsewhere and common tools link to their pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/music");
    const elsewhere = page.getByRole("region", { name: "Elsewhere in the app" });
    await expect(elsewhere.getByRole("link", { name: /^Practice Log/ })).toHaveAttribute("href", "/organise/practice-log");
    await expect(elsewhere.getByRole("link", { name: /^Posture check/ })).toHaveAttribute("href", "/create/visual-feedback");
    await expect(elsewhere.getByRole("link", { name: /^Task of the Day/ })).toHaveAttribute("href", "/create/daily-task");

    const common = page.getByRole("region", { name: "Also for any craft" });
    const shared = [
      { name: /^Learn a technique/, href: "/gym/x/studio-music-learn" },
      { name: /^Daily drill/, href: "/gym/x/studio-music-drill" },
      { name: /^Study a master/, href: "/gym/x/studio-music-master" },
      { name: /^Make a project/, href: "/gym/x/studio-music-project" },
      { name: /^Get feedback/, href: "/gym/x/studio-music-feedback" },
    ];
    for (const tool of shared) {
      await expect(common.getByRole("link", { name: tool.name })).toHaveAttribute("href", tool.href);
    }
    await expectHealthy(page, problems);
  });

  test("opening the Ear step from today's plan shows the ear trainer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/music");
    await page.getByRole("link", { name: "Open Ear" }).click();
    await expect(page).toHaveURL(/\/create\/studio\/ear-trainer\?mode=/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the 'I did it' button marks Sing or play as done and saves without an error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/music");
    const today = page.getByRole("region", { name: "Today, about 10 minutes" });
    const singItem = today.getByRole("listitem").filter({ hasText: "Sing or play" });
    await expect(singItem).toBeVisible();
    // The button only appears while the step is not done. A previous run may already have marked it done.
    const didIt = singItem.getByRole("button", { name: "I did it" });
    if (await didIt.count()) {
      await didIt.click();
    }
    await expect(singItem.getByText(", done", { exact: false })).toHaveCount(1, { timeout: 20_000 });
    await expect(page.getByText("That was not saved", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
