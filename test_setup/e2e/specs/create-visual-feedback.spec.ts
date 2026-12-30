import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/visual-feedback", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e084");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/visual-feedback");
    await expect(page.getByRole("heading", { name: "Visual Feedback" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("each photo kind can be chosen and changes what is rated", async ({ page }) => {
    await page.goto("/create/visual-feedback");
    await expect(page.getByRole("group", { name: "What kind of photo?" })).toBeVisible();

    await page.getByRole("radio", { name: "Stance or posture" }).check({ force: true });
    await expect(page.getByRole("radio", { name: "Stance or posture" })).toBeChecked();
    await expect(page.getByText(/Rated on: stance and balance, alignment/)).toBeVisible();
    await expect(page.getByText(/A photo cannot judge movement or power/)).toBeVisible();

    await page.getByRole("radio", { name: "Drawing or art" }).check({ force: true });
    await expect(page.getByRole("radio", { name: "Drawing or art" })).toBeChecked();
    await expect(page.getByText(/Rated on: proportion, composition/)).toBeVisible();

    await page.getByRole("radio", { name: "Other work" }).check({ force: true });
    await expect(page.getByRole("radio", { name: "Other work" })).toBeChecked();
    await expect(page.getByText(/Rated on: accuracy, structure, clarity, craft and finish/)).toBeVisible();
  });

  test("the form shows its fields and the submit button without sending anything", async ({ page }) => {
    await page.goto("/create/visual-feedback");
    await page.getByLabel("What is it?").fill("Fake practice sketch");
    await expect(page.getByLabel("What is it?")).toHaveValue("Fake practice sketch");
    await expect(page.getByText("Use good light and show the whole subject.")).toBeVisible();

    // Not exercised: "Get feedback" sends the photo to an AI model. It is only checked as enabled.
    await expect(page.getByRole("button", { name: "Get feedback" })).toBeEnabled();
    await expect(
      page.getByText("The photo and your text go to an AI model.", { exact: false }),
    ).toBeVisible();
  });

  test("asking for feedback with no photo or description shows the form errors", async ({ page }) => {
    await page.goto("/create/visual-feedback");
    // Wait for hydration first: a click before it is a native form submit and shows nothing.
    await page.waitForLoadState("networkidle");
    // Validation stops before any request is made, so no model is called.
    await page.getByRole("button", { name: "Get feedback" }).click();
    await expect(page.getByText("Add a photo first.")).toBeVisible();
    await expect(page.getByText('Say what the image shows, for example "figure drawing".')).toBeVisible();
  });

  test("more options opens with level, question and thumbnail controls", async ({ page }) => {
    await page.goto("/create/visual-feedback");
    await page.waitForLoadState("networkidle");
    await page.getByText("More options").click();

    const level = page.getByLabel("Your level");
    await expect(level).toBeVisible();
    await expect(level.locator("option")).toHaveText(["Beginner", "Some experience", "Intermediate", "Advanced"]);
    await level.selectOption("advanced");
    await expect(page.getByText("Advanced", { exact: true }).first()).toBeVisible();

    await page.getByLabel("A question to answer (optional)").fill("Is my stance too narrow?");
    await expect(page.getByText("question added")).toBeVisible();

    const thumbnail = page.getByRole("checkbox", { name: /Keep a tiny thumbnail/ });
    await expect(thumbnail).not.toBeChecked();
    await thumbnail.check();
    await expect(thumbnail).toBeChecked();
  });

  test("the empty state shows before any critique is opened", async ({ page }) => {
    await page.goto("/create/visual-feedback");
    await expect(page.getByText("Your fixes will appear here", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Past critiques", exact: true })).toBeVisible();
    await expect(page.getByText("Nothing saved yet. Each critique is kept here", { exact: false })).toBeVisible();
    // The example is labelled, so it is not mistaken for the learner's own result.
    await expect(page.getByText("Sample text, not your data.")).toBeVisible();
    // No saved critiques means no practice cards yet.
    await expect(page.getByRole("heading", { name: "Practise again", exact: true })).toHaveCount(0);
  });
});
