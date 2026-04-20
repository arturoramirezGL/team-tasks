import { test, expect } from "@playwright/test";

test("home shows kanban board with three columns", async ({ page }) => {
  await page.goto("/");

  const root = page.getByTestId("page-root");
  await expect(root).toBeVisible();

  await expect(page.getByRole("heading", { name: "Team tasks" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Todo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "In Progress" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
});
