import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const NOTICE = "Only administrators can view traces.";
// A well-formed fake trace id (32 lowercase hex characters). No real trace is stored under it.
const FAKE_TRACE_ID = "0123456789abcdef0123456789abcdef";

test.describe("/agent-builder/traces/[traceId]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e027");
  });

  test("a user account sees the admin-only notice instead of the trace", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/agent-builder/traces/${FAKE_TRACE_ID}`);
    await expect(page.getByText(NOTICE)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the notice does not show a trace summary or span tree", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/agent-builder/traces/${FAKE_TRACE_ID}`);
    await expect(page.getByText(NOTICE)).toBeVisible();
    await expect(page.getByRole("heading", { name: /trace/i })).toHaveCount(0);
    await expect(page.getByText("Not found", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a malformed trace id still shows the notice without a server error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/traces/not-a-real-trace-id");
    await expect(page.getByText(NOTICE)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the notice is shown inside the signed-in app shell, not a blank page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/agent-builder/traces/${FAKE_TRACE_ID}`);
    await expect(page.getByText(NOTICE)).toBeVisible();
    await expect(page.getByRole("navigation").first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
