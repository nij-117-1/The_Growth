import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROOM_NAME = "E2E Edit Source Room";
const RENAMED = "E2E Edit Renamed Room";
const MISSING_ID = "00000000-0000-4000-8000-000000000000";

/** Starts a fake room through the new-room form (saving a room does not call a model). Returns its id. */
async function createRoom(page: Page, title: string): Promise<string> {
  await page.goto("/communicate/chat-rooms/new");
  await expect(page.getByRole("heading", { name: "New chat room" })).toBeVisible({ timeout: 20_000 });
  await page.getByLabel("Room name").fill(title);
  await page.getByRole("checkbox", { name: /Facilitator/ }).check();
  await page.getByRole("button", { name: "Start room" }).click();
  await expect(page).toHaveURL(/\/communicate\/chat-rooms\/[0-9a-f-]{36}$/, { timeout: 20_000 });
  const match = page.url().match(/\/([0-9a-f-]{36})$/i);
  if (!match) throw new Error("room id not found in URL");
  return match[1];
}

test.describe("/communicate/chat-rooms/[roomId]/edit", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e044");
  });

  test("the edit page loads with the room's details filled in", async ({ page }) => {
    const problems = watchPage(page);
    const id = await createRoom(page, ROOM_NAME);
    await page.goto(`/communicate/chat-rooms/${id}/edit`);
    await expect(page.getByRole("heading", { name: "Edit room", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Change a room's topic, people, jobs, and turn settings.")).toBeVisible();
    await expect(page.getByLabel("Room name")).toHaveValue(ROOM_NAME);
    await expect(page.getByRole("button", { name: "Save room" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the saved agent stays ticked and the turn modes are shown", async ({ page }) => {
    const problems = watchPage(page);
    const id = await createRoom(page, `${ROOM_NAME} Picks`);
    await page.goto(`/communicate/chat-rooms/${id}/edit`);
    await expect(page.getByRole("heading", { name: "Edit room", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("checkbox", { name: /Facilitator/ })).toBeChecked({ timeout: 20_000 });
    await expect(page.getByRole("radio", { name: /Router \(a model decides\)/ })).toBeVisible();
    await expect(page.getByRole("radio", { name: /Random/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("renaming the room and saving returns to the room page with the new name", async ({ page }) => {
    const problems = watchPage(page);
    const id = await createRoom(page, ROOM_NAME);
    await page.goto(`/communicate/chat-rooms/${id}/edit`);
    await expect(page.getByLabel("Room name")).toHaveValue(ROOM_NAME, { timeout: 20_000 });
    await page.getByLabel("Room name").fill(RENAMED);
    await page.getByRole("button", { name: "Save room" }).click();
    await expect(page).toHaveURL(new RegExp(`/communicate/chat-rooms/${id}$`), { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: RENAMED })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the agent search shows a message when nothing matches", async ({ page }) => {
    const problems = watchPage(page);
    const id = await createRoom(page, `${ROOM_NAME} Search`);
    await page.goto(`/communicate/chat-rooms/${id}/edit`);
    await page.getByRole("searchbox", { name: "Search agents" }).fill("zzqq no such agent");
    await expect(page.getByText('No agent matches "zzqq no such agent".')).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("Cancel returns to the room without saving", async ({ page }) => {
    const problems = watchPage(page);
    const id = await createRoom(page, `${ROOM_NAME} Cancel`);
    await page.goto(`/communicate/chat-rooms/${id}/edit`);
    await expect(page.getByLabel("Room name")).toHaveValue(`${ROOM_NAME} Cancel`, { timeout: 20_000 });
    await page.getByRole("link", { name: "Cancel" }).click();
    await expect(page).toHaveURL(new RegExp(`/communicate/chat-rooms/${id}$`), { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("an unknown room id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/communicate/chat-rooms/${MISSING_ID}/edit`);
    await expect(page.getByRole("heading", { name: "Edit room", exact: true })).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByText(/not found|could not be found|404/i).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
