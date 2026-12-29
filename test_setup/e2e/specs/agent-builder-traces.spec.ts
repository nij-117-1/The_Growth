import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/traces", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e026");
  });

  test("the page loads and shows its heading and description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/traces");
    await expect(page.getByRole("heading", { name: "Agent Traces", exact: true })).toBeVisible();
    await expect(page.getByText("Trace history for agent runs.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a non-admin account is told that only administrators can view traces", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/traces");
    await expect(page.getByText("Only administrators can view traces.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a non-admin account sees no trace list, filters or search box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/traces");
    await expect(page.getByText("Only administrators can view traces.")).toBeVisible();
    await expect(page.getByPlaceholder("Trace name or ID")).toHaveCount(0);
    await expect(page.getByRole("table")).toHaveCount(0);
    await expect(page.getByText("Every agent run, model call, and tool call", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a non-admin account opening a trace URL is also refused", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/traces/fake-trace-id-0001");
    await expect(page.getByText("Only administrators can view traces.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
