import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
}

async function useDarkTheme(page: Page) {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
}

for (const path of ["/", "/search", "/dinners/11111111-1111-4111-8111-111111111111"]) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expectNoSeriousViolations(page);
  });
}

for (const path of ["/login", "/search"]) {
  test(`no serious dark-mode accessibility violations on ${path}`, async ({ page }) => {
    await useDarkTheme(page);
    await page.goto(path);
    await expectNoSeriousViolations(page);
  });
}

test("dark-mode inputs use dark text and a visible focus surface", async ({ page }) => {
  await useDarkTheme(page);
  await page.goto("/login");
  const email = page.getByRole("textbox", { name: "Email" });
  const styles = () => email.evaluate((el) => ({ color: getComputedStyle(el).color, backgroundColor: getComputedStyle(el).backgroundColor }));
  expect(await styles()).toEqual({ color: "rgb(245, 245, 247)", backgroundColor: "rgb(28, 28, 30)" });
  await email.focus();
  await expect.poll(() => styles().then((value) => value.backgroundColor)).toBe("rgb(44, 44, 46)");
});

test("dark-mode date input uses the dark color scheme", async ({ page }) => {
  await useDarkTheme(page);
  await page.goto("/search");
  const scheme = await page.locator('input[type="date"]').evaluate((el) => getComputedStyle(el).colorScheme);
  expect(scheme).toBe("dark");
});

test("skip link moves focus to content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});
