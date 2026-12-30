import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The reader is reached by uploading a PDF in the library (/learn/reader), which opens /learn/reader/<id>.
// The PDF is built in memory with invented text. No model is called: the Ask tab is checked for
// its state only, and its send button is never clicked.
const TITLE = "Fake Lantern Notes";
const ROUTE = "/learn/reader";
// Fake master subject, selected before each test (same setup as learn-reader.spec.ts).
const SUBJECT = "E2E Sample Subject Reader ID";

/**
 * The reader only shows documents under an active master subject. Adds the fake subject on the
 * Learn page if needed and selects it. Does not call any model.
 */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learn", level: 1 })).toBeVisible();
  let card = page.getByRole("listitem").filter({ hasText: SUBJECT });
  if ((await card.count()) === 0) {
    await page.locator("#main-content").getByRole("button", { name: "Add subject" }).click();
    await expect(page.getByRole("heading", { name: "Add master subject" })).toBeVisible();
    await page.getByLabel("Name").fill(SUBJECT);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Skip and add", exact: true }).click();
    card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card.getByRole("heading", { name: SUBJECT })).toBeVisible();
  }
  // Already the active subject: the scope is read on the server, so no click is needed.
  if ((await card.getByRole("button", { name: "Open dashboard" }).count()) > 0) return;
  await card.getByRole("button", { name: "Select and continue" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

/** A one-page PDF with plain text, built in memory so no real file is needed. */
function fakePdf(text: string): Buffer {
  const stream = `BT /F1 24 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) out += `${String(offset).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "ascii");
}

/** Uploads the fake PDF from the library and waits for the reader to open it. */
async function uploadAndOpen(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await page.locator('input[type="file"]').setInputFiles({
    name: `${TITLE}.pdf`,
    mimeType: "application/pdf",
    buffer: fakePdf("Lantern orchard field notes"),
  });
  await expect(page).toHaveURL(/\/learn\/reader\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: TITLE, exact: true })).toBeVisible({ timeout: 30_000 });
  // "Page 1 of 1" appears once the PDF has finished loading, so zoom and search can act on it.
  await expect(page.getByRole("status").filter({ hasText: "Page 1 of 1" })).toBeVisible({ timeout: 30_000 });
}

test.describe("/learn/reader/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e180");
    await ensureActiveSubject(page);
  });

  // Current behaviour, recorded here: with no active subject, the reader returns "Page not found"
  // for every document, including one just uploaded. This test asserts the expected outcome, so it
  // fails while that bug is present. It removes only this account's fake subject; the next test's
  // beforeEach adds and selects it again.
  // With no active subject, a PDF cannot be filed (it would never open), so the library asks for a
  // subject instead of offering an upload. The server refuses an upload too (checked by the route).
  test("with no active subject, the library asks for a subject and offers no upload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn");
    const card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await page.getByRole("button", { name: `Remove ${SUBJECT}` }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove", exact: true }).click();
    await expect(card).toHaveCount(0, { timeout: 20_000 });
    await page.goto(ROUTE);
    await expect(page.getByRole("link", { name: "Choose a subject on Learn" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Add PDF" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("an uploaded PDF opens with its title, a back link and zoom controls", async ({ page }) => {
    const problems = watchPage(page);
    await uploadAndOpen(page);
    await expect(page.getByRole("link", { name: "Back to library" })).toHaveAttribute("href", ROUTE);
    await expect(page.getByRole("button", { name: "Zoom in" })).toBeEnabled();
    const fit = page.getByRole("button", { name: "Fit page to width" });
    await expect(fit).toHaveText(/%$/);
    const before = await fit.textContent();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(fit).not.toHaveText(before ?? "");
    await expectHealthy(page, problems);
  });

  test("the Contents and Marks panel opens with the empty marks message", async ({ page }) => {
    const problems = watchPage(page);
    await uploadAndOpen(page);
    await page.getByRole("button", { name: "Contents and marks" }).click();
    await expect(page.getByRole("tab", { name: "Contents" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Marks (0)" })).toBeVisible();
    await page.getByRole("tab", { name: "Contents" }).click();
    await expect(page.getByLabel("Page number")).toBeVisible();
    await expect(page.getByText("This PDF has no table of contents.")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("tab", { name: "Marks (0)" }).click();
    await expect(page.getByText("Nothing marked yet.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("search finds text in the PDF and reports the match count", async ({ page }) => {
    const problems = watchPage(page);
    await uploadAndOpen(page);
    await page.getByRole("button", { name: "Search in document" }).click();
    await page.getByLabel("Search in this PDF").fill("lantern");
    await page.getByRole("button", { name: "Find", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: /1 match/ })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Page 1", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Ask tab shows its question box with Send disabled until a question is typed", async ({ page }) => {
    const problems = watchPage(page);
    await uploadAndOpen(page);
    await page.getByRole("button", { name: "Ask about this PDF" }).click();
    await expect(page.getByRole("tab", { name: "Ask" })).toBeVisible();
    await expect(page.getByLabel("Your question")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send question" })).toBeDisabled();
    await expect(page.getByRole("group", { name: "How to answer" })).toBeVisible();
    // Not exercised: sending a question calls a model.
    await expectHealthy(page, problems);
  });

  test("an unknown document id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`${ROUTE}/00000000-0000-4000-8000-000000000000`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible({ timeout: 30_000 });
    await expectHealthy(page, problems);
  });
});
