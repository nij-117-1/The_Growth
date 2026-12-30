import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const DESKTOP = { width: 1366, height: 768 };
const PHONE = { width: 390, height: 844 };

test.describe("/general/markdown-viewer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e095");
  });

  test("the page loads with its heading, actions and the sample preview", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize(DESKTOP);
    await page.goto("/general/markdown-viewer");
    await expect(page.getByRole("heading", { name: "Markdown Viewer", level: 1 })).toBeVisible();
    const actions = page.getByRole("group", { name: "Document actions" });
    for (const name of ["Open file", "Download", "Copy", "Sample", "Clear"]) {
      await expect(actions.getByRole("button", { name })).toBeEnabled();
    }
    // The sample document is loaded on first visit; its "#" heading is exposed as level 2 in the preview.
    const preview = page.getByRole("region", { name: "Preview" });
    await expect(preview.getByRole("heading", { name: "Markdown Viewer", level: 2 })).toBeVisible();
    await expect(preview.getByRole("table")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing in the editor updates the rendered preview and the word count", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize(DESKTOP);
    await page.goto("/general/markdown-viewer");
    const editor = page.getByRole("textbox", { name: "Markdown source" });
    await editor.fill("# Fake Notes\n\nSome **bold** test text for Avery Quill.");
    const preview = page.getByRole("region", { name: "Preview" });
    await expect(preview.getByRole("heading", { name: "Fake Notes", level: 2 })).toBeVisible();
    await expect(preview.locator("strong", { hasText: "bold" })).toBeVisible();
    await expect(page.getByText("10 words", { exact: false })).toBeVisible();
    await expect(page.getByText("Saved in this browser")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Sections lists the headings and a tap jumps the preview to one", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize(DESKTOP);
    await page.goto("/general/markdown-viewer");
    const sections = Array.from({ length: 12 }, (_, i) => `## Step ${i + 1}\n\nFake text for step ${i + 1}.\n`).join("\n");
    await page.getByRole("textbox", { name: "Markdown source" }).fill(`# Fake plan\n\n\`\`\`md\n# not a heading\n\`\`\`\n\n${sections}`);
    await page.locator("details summary", { hasText: "Sections" }).click();
    const list = page.getByRole("list", { name: "Sections in this document" });
    await expect(list.getByRole("button")).toHaveCount(13);
    await list.getByRole("button", { name: "Step 9", exact: true }).click();
    await expect(page.getByRole("region", { name: "Preview" }).getByRole("heading", { name: "Step 9", level: 2 })).toBeInViewport();
    await expectHealthy(page, problems);
  });

  test("typed text is kept after a reload in this browser", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize(DESKTOP);
    await page.goto("/general/markdown-viewer");
    const editor = page.getByRole("textbox", { name: "Markdown source" });
    await editor.fill("Remember this fake line: Kestrel 42");
    await expect(page.getByRole("region", { name: "Preview" }).getByText("Kestrel 42")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Markdown source" })).toHaveValue(/Kestrel 42/);
    await expectHealthy(page, problems);
  });

  test("Clear asks first, Keep my text leaves the document alone, and Clear shows the empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize(DESKTOP);
    await page.goto("/general/markdown-viewer");
    const editor = page.getByRole("textbox", { name: "Markdown source" });
    const actions = page.getByRole("group", { name: "Document actions" });
    // The untouched sample clears without a prompt (nothing of the user's is lost), so write own text first.
    await editor.fill("Fake shopping list: Juniper tea, 3 pears");

    await actions.getByRole("button", { name: "Clear" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByText("Clear the document?")).toBeVisible();
    await dialog.getByRole("button", { name: "Keep my text" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(editor).toHaveValue("Fake shopping list: Juniper tea, 3 pears");

    await actions.getByRole("button", { name: "Clear" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Clear", exact: true }).click();
    await expect(editor).toHaveValue("");
    const preview = page.getByRole("region", { name: "Preview" });
    await expect(preview.getByText("Type or paste Markdown, or open a .md file", { exact: false })).toBeVisible();
    await expect(preview.getByRole("button", { name: "Show the sample document" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Download saves the document as document.md", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize(DESKTOP);
    await page.goto("/general/markdown-viewer");
    await page.getByRole("textbox", { name: "Markdown source" }).fill("# Download check");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("group", { name: "Document actions" }).getByRole("button", { name: "Download" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("document.md");
    await expect(page.getByText("Downloaded document.md")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("on a phone the Editor and Preview tabs switch the view, and the overflow menu opens", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize(PHONE);
    await page.goto("/general/markdown-viewer");
    await expect(page.getByRole("heading", { name: "Markdown Viewer", level: 1 })).toBeVisible();
    const tablist = page.getByRole("tablist", { name: "Editor or preview" });
    await expect(tablist.getByRole("tab", { name: "Editor" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("textbox", { name: "Markdown source" })).toBeVisible();

    await tablist.getByRole("tab", { name: "Preview" }).click();
    await expect(tablist.getByRole("tab", { name: "Preview" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("region", { name: "Preview" }).getByRole("heading", { name: "Markdown Viewer", level: 2 })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Markdown source" })).toBeHidden();

    await page.getByRole("button", { name: "More document actions" }).click();
    await expect(page.getByRole("menuitem", { name: "Copy" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Download" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Clear" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });
});
