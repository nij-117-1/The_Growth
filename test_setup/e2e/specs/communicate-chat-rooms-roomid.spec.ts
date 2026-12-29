import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/communicate/chat-rooms/[roomId]";
const ROOM_URL = /\/communicate\/chat-rooms\/[0-9a-f-]{36}$/i;

/** Creates a fake room through the New room form (starter team, no model call) and returns its name. */
async function createRoom(page: Page, title: string): Promise<void> {
  await page.goto("/communicate/chat-rooms/new");
  await page.getByLabel("Room name").fill(title);
  await page.getByLabel("Topic (optional)").fill("Fake topic: should we launch in March?");
  await page.getByRole("button", { name: "Use the starter team" }).click();
  await page.getByRole("button", { name: "Start room" }).click();
  await expect(page).toHaveURL(ROOM_URL, { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

test.describe(ROUTE, () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e043");
  });

  test("an unknown or malformed room id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/00000000-0000-4000-8000-000000000000");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await page.goto("/communicate/chat-rooms/not-a-room-id");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  // Bug check: a missing room must answer with HTTP 404, not 200 (soft 404). Kept failing on purpose.
  test("an unknown room id answers with HTTP 404", async ({ page }) => {
    const unknown = await page.goto("/communicate/chat-rooms/00000000-0000-4000-8000-000000000000");
    expect(unknown?.status()).toBe(404);
  });

  test("a new room opens with its name, topic, mode and people", async ({ page }) => {
    const problems = watchPage(page);
    const title = `E2E launch review ${Date.now()}`;
    await createRoom(page, title);
    await expect(page.getByText("Fake topic: should we launch in March?")).toBeVisible();
    await expect(page.getByText("Router picks the speaker")).toBeVisible();
    const people = page.getByRole("complementary", { name: "People in this room" });
    await expect(people.getByText("(you)")).toBeVisible();
    await expect(people.getByText(/Model:/).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty room shows prompts and keeps model-backed controls disabled", async ({ page }) => {
    const problems = watchPage(page);
    await createRoom(page, `E2E empty room ${Date.now()}`);
    await expect(page.getByText("Say hello, or ask someone by name.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Catch me up" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Download" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Next round" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();

    // Filling the box from a prompt is local only. Send itself is not clicked (it starts a model reply).
    await page.getByRole("button", { name: "Where do we agree, and where do we not?" }).click();
    await expect(page.getByLabel("Message the room")).toHaveValue("Where do we agree, and where do we not?");
    await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Ask buttons add an @name to the message box and Raise hand gives the user the floor", async ({ page }) => {
    const problems = watchPage(page);
    await createRoom(page, `E2E ask room ${Date.now()}`);
    await page.getByRole("button", { name: /^Ask / }).first().click();
    await expect(page.getByLabel("Message the room")).toHaveValue(/^@\S.*\s$/);

    await page.getByRole("button", { name: "Raise hand" }).click();
    await expect(page.getByRole("button", { name: "Your turn" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("It is your turn. Type your message.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Edit opens the room form with the saved room name", async ({ page }) => {
    const problems = watchPage(page);
    const title = `E2E editable room ${Date.now()}`;
    await createRoom(page, title);
    await page.getByRole("link", { name: "Edit" }).click();
    await expect(page).toHaveURL(/\/communicate\/chat-rooms\/[0-9a-f-]{36}\/edit$/i);
    await expect(page.getByLabel("Room name")).toHaveValue(title);
    await expectHealthy(page, problems);
  });
});
