import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** The page opens straight on the last diagram session (no session list first). */
async function openDiagram(page: Page): Promise<void> {
  await page.goto("/general/diagram");
  await expect(page.getByRole("heading", { name: "Diagram Generator" }).first()).toBeVisible({ timeout: 20_000 });
}

test.describe("/general/diagram", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e093");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await openDiagram(page);
    await expect(page.getByRole("heading", { name: "Diagram Generator" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("start state shows the form, a sample of the code and the generate button (not clicked)", async ({ page }) => {
    const problems = watchPage(page);
    await openDiagram(page);
    await expect(page.getByText("See what the code looks like")).toBeVisible();
    // Generate calls the AI model, so only check it is visible and enabled.
    await expect(page.getByRole("button", { name: "Generate diagram" })).toBeEnabled();
    await expect(page.getByText("AI-generated. Your instruction, details and diagram code are sent to the AI model.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start a new diagram" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Mermaid and Draw.io format tabs switch their help text and code field", async ({ page }) => {
    const problems = watchPage(page);
    await openDiagram(page);
    const mermaidTab = page.getByRole("tab", { name: "Mermaid" });
    const drawioTab = page.getByRole("tab", { name: "Draw.io" });
    await expect(mermaidTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Quick text-based diagrams for docs and READMEs.")).toBeVisible();

    await drawioTab.click();
    await expect(drawioTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Shapes you can drag around in the draw.io editor.")).toBeVisible();
    await expect(page.getByText("See what the code looks like")).toBeVisible();

    await mermaidTab.click();
    await expect(page.getByText("Quick text-based diagrams for docs and READMEs.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example button fills in the instruction and details", async ({ page }) => {
    const problems = watchPage(page);
    await openDiagram(page);
    await page.getByRole("group", { name: "Load an example" }).getByRole("button", { name: "Sequence" }).click();
    await expect(page.getByLabel("What should the diagram show?")).toHaveValue("Sequence diagram of an online card payment");
    await expect(page.getByLabel("Details (optional)")).toHaveValue(/declined card/);
    await expectHealthy(page, problems);
  });

  test("own Mermaid code can be entered, then cleared with Start a new diagram", async ({ page }) => {
    const problems = watchPage(page);
    await openDiagram(page);
    await page.getByText("Start from your own code").click();
    const codeField = page.getByLabel("Mermaid code (optional)");
    await codeField.fill("flowchart LR\n  Ana[Sign in] --> Ben[Dashboard]");
    await expect(page.getByRole("button", { name: "Update diagram" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Start a new diagram" })).toBeVisible();

    await page.getByRole("button", { name: "Start a new diagram" }).click();
    await expect(codeField).toHaveValue("");
    await expect(page.getByRole("button", { name: "Generate diagram" })).toBeEnabled();
    await expect(page.getByText("See what the code looks like")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
