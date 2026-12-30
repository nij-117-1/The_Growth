import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/general/vision", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e100");
  });

  test("the page loads and shows the Vision Converter heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/vision");
    await expect(page.getByRole("heading", { name: "Vision Converter" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows the image picker, instruction field and an enabled Convert button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/vision");
    await expect(page.getByText("PNG, JPG, or WEBP", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Instruction (optional)", { exact: true })).toHaveValue("Convert the image to markdown.");
    // Not clicked: pressing it sends the image to an AI model.
    await expect(page.getByRole("button", { name: "Convert to Markdown", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state explains where the Markdown will appear", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/vision");
    await expect(page.getByText("No conversion yet", { exact: true })).toBeVisible();
    await expect(page.getByText("The Markdown appears here, ready to edit, copy or download.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("choosing a non-image file shows the image error and does not select it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/vision");
    await page.getByLabel("Image", { exact: true }).setInputFiles({
      name: "fake-notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Invented sample text, not an image."),
    });
    await expect(page.getByText("That file is not an image. Choose a PNG, JPG, or WEBP.")).toBeVisible();
    await expect(page.getByText("fake-notes.txt")).toHaveCount(0);
    await expect(page.getByText("No conversion yet", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Convert with no image shows the choose-an-image error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/vision");
    // Wait for hydration: a click before it does nothing, so the error would never appear.
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Convert to Markdown", exact: true }).click();
    await expect(page.getByText("Choose an image to convert first.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the focus choices fill the instruction with one tap and show which one is picked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/vision");
    const tables = page.getByRole("button", { name: "Tables and prices", exact: true });
    await expect(page.getByRole("button", { name: "Whole image", exact: true })).toHaveAttribute("aria-pressed", "true");
    await tables.click();
    await expect(tables).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Instruction (optional)", { exact: true })).toHaveValue(/Markdown table/);
    await expectHealthy(page, problems);
  });

  test("typing an instruction keeps the text typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/vision");
    const instruction = page.getByLabel("Instruction (optional)", { exact: true });
    await instruction.fill("Extract the fake price table only.");
    await expect(instruction).toHaveValue("Extract the fake price table only.");
    await expectHealthy(page, problems);
  });
});
