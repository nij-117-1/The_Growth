import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROOM_NAME = "E2E Launch Review";
const DELETE_ROOM_NAME = "E2E Delete Me";

/** Starts a room through the new-room form (no model is called when a room is saved). */
async function startRoom(page: Page, title: string): Promise<void> {
  await page.goto("/communicate/chat-rooms/new");
  await expect(page.getByRole("heading", { name: "New chat room" })).toBeVisible({ timeout: 20_000 });
  await page.getByLabel("Room name").fill(title);
  await page.getByRole("checkbox", { name: /Facilitator/ }).check();
  await page.getByRole("button", { name: "Start room" }).click();
  await expect(page).toHaveURL(/\/communicate\/chat-rooms\/[0-9a-f-]{36}$/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 20_000 });
}

test.describe("/communicate/chat-rooms", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e042");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms");
    await expect(page.getByRole("heading", { name: "Chat rooms", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Group talks with several agents and you.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the first-run empty state for a new account", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms");
    await expect(page.getByText("No rooms yet")).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("New room opens the new-room form with the starter agents", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms");
    await page.getByRole("link", { name: "New room" }).click();
    await expect(page).toHaveURL(/\/communicate\/chat-rooms\/new$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "New chat room" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Facilitator/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Use the starter team" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the new-room agent search shows a message when nothing matches", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/chat-rooms/new");
    await page.getByRole("searchbox", { name: "Search agents" }).fill("zzqq no such agent");
    await expect(page.getByText('No agent matches "zzqq no such agent".')).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("a room started from the form appears in the list", async ({ page }) => {
    const problems = watchPage(page);
    await startRoom(page, ROOM_NAME);
    await page.goto("/communicate/chat-rooms");
    await expect(page.getByRole("link", { name: new RegExp(ROOM_NAME) })).toBeVisible({ timeout: 20_000 });
    // Clean up so the account is back to its first-run state for the other tests.
    await page.getByRole("button", { name: `Delete ${ROOM_NAME}` }).click();
    await page.getByRole("button", { name: `Confirm delete of ${ROOM_NAME}` }).click();
    await expect(page.getByRole("link", { name: new RegExp(ROOM_NAME) })).toHaveCount(0, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("a room can be deleted with two taps", async ({ page }) => {
    const problems = watchPage(page);
    await startRoom(page, DELETE_ROOM_NAME);
    await page.goto("/communicate/chat-rooms");
    await page.getByRole("button", { name: `Delete ${DELETE_ROOM_NAME}` }).click();
    await page.getByRole("button", { name: `Confirm delete of ${DELETE_ROOM_NAME}` }).click();
    await expect(page.getByRole("link", { name: new RegExp(DELETE_ROOM_NAME) })).toHaveCount(0, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
