# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: task-form-dialog.spec.ts >> task form dialog scrolls inside the form body on short viewports
- Location: e2e/task-form-dialog.spec.ts:30:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-slot="dialog-content"] .overflow-y-auto')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-slot="dialog-content"] .overflow-y-auto')

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - button "Toggle theme" [disabled]
  - generic [ref=e4]:
    - generic [ref=e5]:
      - generic [ref=e6]:
        - heading "Team tasks" [level=1] [ref=e7]
        - paragraph [ref=e8]: Track work across your board columns without leaving this page.
      - generic [ref=e9]:
        - button "New task" [active] [ref=e10]
        - button "Add column" [ref=e11]
    - generic [ref=e12]:
      - generic [ref=e13]:
        - generic [ref=e14]:
          - heading "Todo" [level=2] [ref=e15]
          - button "Column actions" [ref=e17]:
            - img
        - generic "Drag to reorder or move to another column" [ref=e20]:
          - generic [ref=e21]:
            - generic [ref=e23]: "?"
            - generic [ref=e24]:
              - generic [ref=e25]:
                - 'combobox "Assigned: Unassigned" [ref=e26] [cursor=pointer]':
                  - option "Unassigned" [selected]
                  - option "Team member 1"
                  - option "Team member 2"
                  - option "Team member 3"
                  - option "Team member 4"
                - img
              - button "Task actions" [ref=e27]:
                - img
          - generic [ref=e28]:
            - generic [ref=e29]: demo
            - generic [ref=e31]: Medium
            - generic [ref=e32]: demo desc
      - generic [ref=e33]:
        - generic [ref=e34]:
          - heading "In Progress" [level=2] [ref=e35]
          - button "Column actions" [ref=e37]:
            - img
        - generic "Drag to reorder or move to another column" [ref=e40]:
          - generic [ref=e41]:
            - generic [ref=e43]: T4
            - generic [ref=e44]:
              - generic [ref=e45]:
                - 'combobox "Assigned: Team member 4" [ref=e46] [cursor=pointer]':
                  - option "Unassigned"
                  - option "Team member 1"
                  - option "Team member 2"
                  - option "Team member 3"
                  - option "Team member 4" [selected]
                - img
              - button "Task actions" [ref=e47]:
                - img
          - generic [ref=e48]:
            - generic [ref=e49]: Completed task
            - generic [ref=e51]: Low
            - generic [ref=e52]: Completed task
      - generic [ref=e53]:
        - generic [ref=e54]:
          - heading "Done" [level=2] [ref=e55]
          - button "Column actions" [ref=e57]:
            - img
        - generic "Drag to reorder or move to another column" [ref=e60]:
          - generic [ref=e61]:
            - generic [ref=e63]: T2
            - generic [ref=e64]:
              - generic [ref=e65]:
                - 'combobox "Assigned: Team member 2" [ref=e66] [cursor=pointer]':
                  - option "Unassigned"
                  - option "Team member 1"
                  - option "Team member 2" [selected]
                  - option "Team member 3"
                  - option "Team member 4"
                - img
              - button "Task actions" [ref=e67]:
                - img
          - generic [ref=e68]:
            - generic [ref=e69]: DEmo task 2
            - generic [ref=e71]: High
            - generic [ref=e72]: DEmo task description 2
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | test("task form dialog has no horizontal overflow on the popup", async ({
  4  |   page,
  5  | }) => {
  6  |   await page.setViewportSize({ width: 960, height: 720 });
  7  |   await page.goto("/");
  8  |   await page.getByRole("button", { name: "New task" }).click();
  9  |   const dialog = page.locator('[data-slot="dialog-content"]');
  10 |   await expect(dialog).toBeVisible();
  11 | 
  12 |   const metrics = await dialog.evaluate((el) => {
  13 |     const style = getComputedStyle(el);
  14 |     return {
  15 |       scrollWidth: el.scrollWidth,
  16 |       clientWidth: el.clientWidth,
  17 |       scrollHeight: el.scrollHeight,
  18 |       clientHeight: el.clientHeight,
  19 |       overflowX: style.overflowX,
  20 |       overflowY: style.overflowY,
  21 |     };
  22 |   });
  23 | 
  24 |   expect(metrics.overflowX).toBe("hidden");
  25 |   expect(metrics.overflowY).toBe("hidden");
  26 |   expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  27 |   expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1);
  28 | });
  29 | 
  30 | test("task form dialog scrolls inside the form body on short viewports", async ({
  31 |   page,
  32 | }) => {
  33 |   await page.setViewportSize({ width: 960, height: 420 });
  34 |   await page.goto("/");
  35 |   await page.getByRole("button", { name: "New task" }).click();
  36 |   const scrollBody = page.locator('[data-slot="dialog-content"] .overflow-y-auto');
> 37 |   await expect(scrollBody).toBeVisible();
     |                            ^ Error: expect(locator).toBeVisible() failed
  38 |   const inner = await scrollBody.evaluate((el) => ({
  39 |     scrollHeight: el.scrollHeight,
  40 |     clientHeight: el.clientHeight,
  41 |   }));
  42 |   expect(inner.scrollHeight).toBeGreaterThan(inner.clientHeight);
  43 | });
  44 | 
```