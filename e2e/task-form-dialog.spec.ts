import { expect, test } from "@playwright/test";

test("task form dialog has no horizontal overflow on the popup", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 720 });
  await page.goto("/");
  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.locator('[data-slot="dialog-content"]');
  await expect(dialog).toBeVisible();

  const metrics = await dialog.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      overflowX: style.overflowX,
      overflowY: style.overflowY,
    };
  });

  expect(metrics.overflowX).toBe("hidden");
  expect(metrics.overflowY).toBe("hidden");
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1);
});

test("task form dialog scrolls inside the form body on short viewports", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 420 });
  await page.goto("/");
  await page.getByRole("button", { name: "New task" }).click();
  const scrollBody = page.locator('[data-slot="dialog-content"] .overflow-y-auto');
  await expect(scrollBody).toBeVisible();
  const inner = await scrollBody.evaluate((el) => ({
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
  expect(inner.scrollHeight).toBeGreaterThan(inner.clientHeight);
});
