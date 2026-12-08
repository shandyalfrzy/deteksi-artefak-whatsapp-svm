import { test, expect } from "@playwright/test";
test("neo brutalist overview renders in light, dark and mobile layouts", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.getByRole("heading", { name: "Every image leaves a trace." }),
  ).toBeVisible();
  await expect(page.locator(".tool-card")).toHaveCount(3);
  await page.screenshot({
    path: "../docs/screenshots/overview-light.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Ganti tema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.screenshot({
    path: "../docs/screenshots/overview-dark.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Ganti tema" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.screenshot({
    path: "../docs/screenshots/overview-mobile.png",
    fullPage: true,
  });
  await page.goto("/analyzer");
  await page.screenshot({
    path: "../docs/screenshots/analyzer-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: "../docs/screenshots/analyzer.png",
    fullPage: true,
  });
});
