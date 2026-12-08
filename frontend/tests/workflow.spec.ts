import { test, expect } from "@playwright/test";
import path from "path";
test("navigation, theme, empty research state and lab controls", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Every image leaves a trace.",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ganti tema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Ganti tema" }).click();
  await page.getByRole("link", { name: "Processing Lab", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Image Processing Lab" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Terapkan parameter & proses" }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "Methodology", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Dari piksel menjadi bukti statistik." }),
  ).toBeVisible();
  await page.screenshot({
    path: "../docs/screenshots/methodology.png",
    fullPage: true,
  });
});
test("real backend upload, lab processing, dataset and performance", async ({
  page,
}) => {
  await page.goto("/analyzer");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles(path.resolve("../dataset/simulated/sim_0000_0.jpg"));
  await page
    .getByRole("button", { name: "Analisis citra", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: "Hasil ekstraksi fitur" }),
  ).toBeVisible({ timeout: 30000 });
  await page.goto("/lab");
  await page
    .getByLabel("Unggah citra lab")
    .setInputFiles(path.resolve("../dataset/simulated/sim_0000_0.jpg"));
  await page
    .getByRole("button", { name: "Terapkan parameter & proses" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Histogram RGB", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await page.screenshot({
    path: "../docs/screenshots/lab.png",
    fullPage: true,
  });
  await page.goto("/dataset");
  await expect(page.getByText("30 pasangan · 60 citra")).toBeVisible();
  await page.goto("/performance");
  await expect(
    page.getByRole("heading", { name: "svm", exact: true }),
  ).toBeVisible();
  await page.goto("/compare");
  const files = page.locator("input[type=file]");
  await files
    .nth(0)
    .setInputFiles(path.resolve("../dataset/simulated/sim_0000_0.jpg"));
  await files
    .nth(1)
    .setInputFiles(path.resolve("../dataset/simulated/sim_0000_0.jpg"));
  await page
    .getByRole("button", { name: "Bandingkan citra", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Perbandingan kualitas citra" }),
  ).toBeVisible();
  await expect(page.getByText(/∞ \(identik\)/)).toBeVisible();
});
