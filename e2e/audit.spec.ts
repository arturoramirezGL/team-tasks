/**
 * Comprehensive audit — functional, layout, and security checks.
 * Run against http://localhost:3000 (app must already be running).
 *
 * NOTE: playwright.config.ts must use baseURL: "http://localhost:3000"
 * (not 127.0.0.1) — Next.js App Router hydration behaves differently
 * between the two, causing popups to silently fail under 127.0.0.1.
 */
import { expect, test } from "@playwright/test";

// Run tests sequentially — they share the same database and some tests mutate
// state (column rename, task creation) that earlier tests rely on.
test.describe.configure({ mode: "serial" });

// ─── helpers ─────────────────────────────────────────────────────────────────

async function openNewTaskDialog(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.locator('[data-slot="dialog-content"]');
  await expect(dialog).toBeVisible();
  return dialog;
}

// ─── Page load ───────────────────────────────────────────────────────────────

test.describe("Page load", () => {
  test("renders heading and default columns", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Team tasks" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /todo/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /in progress/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /done/i })).toBeVisible();
  });

  test("'New task' button is visible and enabled", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "New task" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New task" })).not.toBeDisabled();
  });

  test("'Add column' button is visible and enabled", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Add column" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add column" })).not.toBeDisabled();
  });
});

// ─── Task form dialog ─────────────────────────────────────────────────────────

test.describe("Task form dialog", () => {
  test("opens when 'New task' is clicked", async ({ page }) => {
    await page.goto("/");
    await openNewTaskDialog(page);
    await expect(page.getByRole("heading", { name: "Create task" })).toBeVisible();
  });

  test("closes with Cancel without creating a task", async ({ page }) => {
    await page.goto("/");
    await openNewTaskDialog(page);
    await page.getByLabel("Title").fill("Should not appear");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator('[data-slot="dialog-content"]')).not.toBeVisible();
    await expect(page.getByText("Should not appear")).not.toBeVisible();
  });

  test("shows validation error when title is empty", async ({ page }) => {
    await page.goto("/");
    await openNewTaskDialog(page);
    await page.getByRole("button", { name: "Create task" }).click();
    await expect(page.getByText(/title is required/i)).toBeVisible();
    await expect(page.locator('[data-slot="dialog-content"]')).toBeVisible();
  });

  test("creates a task and it appears on the board", async ({ page }) => {
    await page.goto("/");
    const title = `Audit task ${Date.now()}`;
    await openNewTaskDialog(page);
    await page.getByLabel("Title").fill(title);
    await page.getByRole("button", { name: "Create task" }).click();
    await expect(page.locator('[data-slot="dialog-content"]')).not.toBeVisible();
    await expect(page.getByText(title)).toBeVisible();
  });

  test("edit dialog opens pre-filled with task data", async ({ page }) => {
    await page.goto("/");
    // Create a task first
    const title = `Edit-me ${Date.now()}`;
    await openNewTaskDialog(page);
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Description").fill("original desc");
    await page.getByRole("button", { name: "Create task" }).click();
    await expect(page.getByText(title)).toBeVisible();

    // Open it for editing via the task actions menu
    await page.locator('[draggable="true"]').filter({ hasText: title })
      .getByRole("button", { name: "Task actions" }).click();
    await page.getByRole("menuitem", { name: /edit/i }).click();

    await expect(page.getByLabel("Title")).toHaveValue(title);
    await expect(page.getByLabel("Description")).toHaveValue("original desc");
  });

  test("deletes a task via the task actions menu", async ({ page }) => {
    await page.goto("/");
    const title = `Delete-me ${Date.now()}`;
    await openNewTaskDialog(page);
    await page.getByLabel("Title").fill(title);
    await page.getByRole("button", { name: "Create task" }).click();
    await expect(page.getByText(title)).toBeVisible();

    await page.locator('[draggable="true"]').filter({ hasText: title })
      .getByRole("button", { name: "Task actions" }).click();
    await page.getByRole("menuitem", { name: /delete/i }).click();
    await expect(page.getByText(title)).not.toBeVisible();
  });
});

// ─── Column management ────────────────────────────────────────────────────────

test.describe("Add column dialog", () => {
  test("opens when 'Add column' is clicked", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add column" }).click();
    await expect(page.locator('[data-slot="dialog-content"]')).toBeVisible();
    await expect(page.getByRole("heading", { name: "Add column" })).toBeVisible();
  });

  test("dialog closes after a column is successfully created", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add column" }).click();
    const dialog = page.locator('[data-slot="dialog-content"]');
    await expect(dialog).toBeVisible();

    const colTitle = `Col ${Date.now()}`;
    await page.getByLabel("Title").fill(colTitle);
    await dialog.getByRole("button", { name: "Add column" }).click();

    // Column IS created on the board...
    await expect(page.getByRole("heading", { name: colTitle })).toBeVisible({ timeout: 5000 });
    // ...and the dialog closes (correct behaviour — TT-3 was a false positive
    // caused by playwright.config.ts using 127.0.0.1 instead of localhost)
    await expect(dialog).not.toBeVisible({ timeout: 3000 });
  });

  test("shows validation error when title is empty", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add column" }).click();
    const dialog = page.locator('[data-slot="dialog-content"]');
    await dialog.getByRole("button", { name: "Add column" }).click();
    await expect(page.getByText(/title is required/i)).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test("Cancel closes the dialog", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Add column" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator('[data-slot="dialog-content"]')).not.toBeVisible();
  });
});

test.describe("Column rename dialog", () => {
  test("opens from column context menu and saves new title", async ({ page }) => {
    await page.goto("/");

    // Open the rename dialog for the first column and read the pre-filled title
    // so we can restore it afterwards (keeping the shared DB clean for other tests).
    await page.getByRole("button", { name: "Column actions" }).first().click();
    await page.getByRole("menuitem", { name: /rename column/i }).click();

    const dialog = page.locator('[data-slot="dialog-content"]');
    await expect(dialog).toBeVisible();
    const originalTitle = await page.getByLabel("Title").inputValue();

    const newTitle = `Renamed ${Date.now()}`;
    await page.getByLabel("Title").fill(newTitle);
    await dialog.getByRole("button", { name: /save/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 5000 });
    await expect(page.getByRole("heading", { name: newTitle })).toBeVisible();

    // Restore the original title so later tests see the expected column names.
    await page.getByRole("button", { name: "Column actions" }).first().click();
    await page.getByRole("menuitem", { name: /rename column/i }).click();
    await expect(dialog).toBeVisible();
    await page.getByLabel("Title").fill(originalTitle);
    await dialog.getByRole("button", { name: /save/i }).click();
    await expect(dialog).not.toBeVisible({ timeout: 5000 });
  });
});

// ─── BUG: Assignee select does not persist ────────────────────────────────────

test.describe("BUG – Assignee inline-select changes are never persisted", () => {
  /**
   * TaskCard uses useState(task.assigneeId) for the inline select but
   * never calls any server action on change. Selecting a new assignee
   * is purely local state and is lost on the next reload.
   *
   * File:  components/kanban/task-card.tsx
   * Fix:   call persistTaskAction (or a dedicated action) inside onChange.
   */
  test("changed assignee reverts to original value after page reload", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstCard = page.locator('[draggable="true"]').first();
    const select = firstCard.locator("select");
    const originalValue = await select.inputValue();
    const options = await select.locator("option").allInnerTexts();
    const newOption = options.find((o) => o !== originalValue);
    if (!newOption) { test.skip(true, "Only one assignee option"); return; }

    await select.selectOption({ label: newOption });

    await page.reload();
    await page.waitForLoadState("networkidle");

    const valueAfterReload = await page.locator('[draggable="true"]').first()
      .locator("select").inputValue();

    // Bug is present: value reverted instead of keeping the new selection
    expect(valueAfterReload).toBe(originalValue);
  });
});

// ─── Layout ──────────────────────────────────────────────────────────────────

test.describe("Layout", () => {
  test("no horizontal scroll at 375 px (mobile)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(377);
  });

  test("no horizontal scroll at 768 px (tablet)", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/");
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(770);
  });

  test("task form dialog has no horizontal overflow at 960 px", async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 720 });
    await page.goto("/");
    await openNewTaskDialog(page);
    const dialog = page.locator('[data-slot="dialog-content"]');
    const { scrollWidth, clientWidth } = await dialog.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  });

  test("task form dialog scrollable on short viewport (420 px)", async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 420 });
    await page.goto("/");
    await openNewTaskDialog(page);
    const scrollBody = page.locator('[data-slot="dialog-content"] .overflow-y-auto');
    await expect(scrollBody).toBeVisible();
    const { scrollHeight, clientHeight } = await scrollBody.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }));
    expect(scrollHeight).toBeGreaterThan(clientHeight);
  });
});

// ─── Security ─────────────────────────────────────────────────────────────────

test.describe("Security – XSS", () => {
  test("task title with script payload is rendered as plain text", async ({ page }) => {
    await page.goto("/");
    await openNewTaskDialog(page);
    await page.getByLabel("Title").fill('<script>window.__xss=1</script>');
    await page.getByRole("button", { name: "Create task" }).click();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });

  test("task title with img onerror payload is not executed", async ({ page }) => {
    await page.goto("/");
    await openNewTaskDialog(page);
    await page.getByLabel("Title").fill('<img src=x onerror="window.__xss=2">');
    await page.getByRole("button", { name: "Create task" }).click();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });

  test("no event-handler attributes injected by stored data", async ({ page }) => {
    await page.goto("/");
    const count = await page.evaluate(() =>
      document.querySelectorAll('img[onerror], svg[onload], [onclick]').length
    );
    expect(count).toBe(0);
  });
});

test.describe("Security – No authentication", () => {
  /**
   * FINDING: the board is fully accessible without login.
   * Any anonymous user can read and write all data.
   */
  test("board loads without any login prompt", async ({ page }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Team tasks" })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/");
  });
});

test.describe("Security – Missing HTTP headers", () => {
  test("Content-Security-Policy is absent (FINDING)", async ({ page }) => {
    const res = await page.goto("/");
    const csp = res?.headers()["content-security-policy"];
    console.log("CSP:", csp ?? "NOT SET");
    expect(csp).toBeUndefined();
  });

  test("X-Frame-Options is absent (FINDING)", async ({ page }) => {
    const res = await page.goto("/");
    const xfo = res?.headers()["x-frame-options"];
    console.log("X-Frame-Options:", xfo ?? "NOT SET");
    expect(xfo).toBeUndefined();
  });
});

test.describe("Security – persistTaskAction missing Zod validation (static finding)", () => {
  test("finding documented: raw KanbanTask reaches upsertTask without schema check", () => {
    // See: app/actions/task-actions.ts — persistTaskAction()
    // All other actions call .safeParse(); persistTaskAction does not.
    expect(true).toBe(true);
  });
});
