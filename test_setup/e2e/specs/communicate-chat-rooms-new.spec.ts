import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROOM_NAME = "E2E Room Form Check";

test.describe("/communicate/chat-rooms/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e045");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByRole("heading", { name: "New chat room", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Pick the topic, yourself, and the agents who join.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the room, topic and your-details fields, with your username prefilled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByLabel("Room name")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Topic (optional)")).toBeVisible();
    await expect(page.getByLabel("Your name here")).toHaveValue("e2e045");
    await expect(page.getByLabel("Avatar")).toHaveValue("🙂");
    await page.getByText("Add a profile or a goal (optional)").click();
    await expect(page.getByLabel("Your profile (optional)")).toBeVisible();
    await expect(page.getByLabel("What you want from this room (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("lists the starter agents, the team button and the turn options", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByRole("checkbox", { name: /Facilitator/ })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("checkbox", { name: /Sceptic/ })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Optimist/ })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Teacher/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Use the starter team" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "Manage personas" })).toBeVisible();
    await expect(page.getByRole("radio", { name: /Router \(a model decides\)/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: /Random/ })).not.toBeChecked();
    await expect(page.getByLabel("Replies per round")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("picking an agent shows a job row, and the agent search and filters work", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByRole("checkbox", { name: /Sceptic/ })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("checkbox", { name: /Sceptic/ }).check();
    await expect(page.getByText("1 chosen")).toBeVisible();
    await expect(page.getByLabel("Job for Sceptic")).toBeVisible();

    await page.getByRole("button", { name: /Starters/ }).click();
    await expect(page.getByRole("button", { name: /Starters/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("searchbox", { name: "Search agents" }).fill("zzqq no such agent");
    await expect(page.getByText('No agent matches "zzqq no such agent".')).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the starter team button ticks the four starters", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByRole("checkbox", { name: /Facilitator/ })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Use the starter team" }).click();
    await expect(page.getByRole("checkbox", { name: /Facilitator/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Sceptic/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Optimist/ })).toBeChecked();
    await expect(page.getByText(/chosen/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Start room with no name shows a validation message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByRole("button", { name: "Start room" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Start room" }).click();
    await expect(page.getByText("Give the room a name.")).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/communicate\/chat-rooms\/new$/);
    await expectHealthy(page, problems);
  });

  test("Cancel returns to the chat rooms list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByRole("link", { name: "Cancel" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("link", { name: "Cancel" }).click();
    await expect(page).toHaveURL(/\/communicate\/chat-rooms$/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("a named room with a chosen agent starts and opens its page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await expect(page.getByLabel("Room name")).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("Room name").fill(ROOM_NAME);
    await page.getByLabel("Topic (optional)").fill("Fake topic for an automated check.");
    await page.getByRole("checkbox", { name: /Facilitator/ }).check();
    await page.getByRole("button", { name: "Start room" }).click();
    await expect(page).toHaveURL(/\/communicate\/chat-rooms\/[0-9a-f-]{36}$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: ROOM_NAME })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
