import { expect, type Page } from "@playwright/test";

/**
 * Records problems that mean a page is broken: uncaught JavaScript errors and server errors (5xx)
 * on the page's own address. Call watchPage() before navigating, and expectHealthy() after.
 */
export function watchPage(page: Page): { pageErrors: string[]; serverErrors: string[] } {
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 500) serverErrors.push(`${response.status()} ${response.url()}`);
  });
  return { pageErrors, serverErrors };
}

/** Fails if the page crashed, shows the app's error screen, or caused uncaught errors. */
export async function expectHealthy(page: Page, problems: { pageErrors: string[]; serverErrors: string[] }): Promise<void> {
  await expect(page.getByText("Application error", { exact: false })).toHaveCount(0);
  expect(problems.serverErrors, "server errors while loading the page").toEqual([]);
  expect(problems.pageErrors, "uncaught page errors").toEqual([]);
}
