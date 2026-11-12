import { test, expect, type Page } from '@playwright/test';

const TOOLTIP_TEXT = 'Hold right-click and drag to resize (double-click to reset)';
const ACTIVE_ORANGE_CLASS = /(^|\s)bg-\[#ff5722\](\s|$)/;

async function waitForWorkspaceReady(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/problems/two-sum');
  await expect(page.locator('#vertical-split-handle')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#horizontal-split-handle')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 30000 });
}

async function getBox(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Missing bounding box for ${selector}`);
  return box;
}

test.describe('Problem Workspace Resizable Panels', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        if (!sessionStorage.getItem('__bugsnip_resize_test_init')) {
          localStorage.removeItem('bugsnip_split_x');
          localStorage.removeItem('bugsnip_split_y');
          sessionStorage.setItem('__bugsnip_resize_test_init', '1');
        }
      } catch {
        // ignore
      }
    });
  });

  test('1. Right-button drag on vertical handle resizes panels and clears highlight on release', async ({ page }) => {
    await waitForWorkspaceReady(page);

    const handle = page.locator('#vertical-split-handle');
    const initialPaneBox = await getBox(page, '#problem-pane');
    const handleBox = await getBox(page, '#vertical-split-handle');
    const startX = handleBox.x + handleBox.width / 2;
    const startY = handleBox.y + handleBox.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down({ button: 'right' });

    await expect(handle).toHaveAttribute('data-dragging', 'true');
    await expect(handle).toHaveClass(ACTIVE_ORANGE_CLASS);
    await expect(page.getByTestId('split-drag-overlay')).toBeVisible();
    const dragBodyState = await page.evaluate(() => ({
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    }));
    expect(dragBodyState.cursor).toBe('col-resize');
    expect(dragBodyState.userSelect).toBe('none');

    await page.mouse.move(startX + 160, startY, { steps: 10 });
    await page.waitForTimeout(50);

    const draggedPaneBox = await getBox(page, '#problem-pane');
    expect(draggedPaneBox.width).toBeGreaterThan(initialPaneBox.width + 100);

    await page.mouse.up({ button: 'right' });

    await expect(handle).toHaveAttribute('data-dragging', 'false');
    await expect(handle).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    await expect(page.getByTestId('split-drag-overlay')).toHaveCount(0);
    const afterReleaseBodyState = await page.evaluate(() => ({
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    }));
    expect(afterReleaseBodyState.cursor).toBe('');
    expect(afterReleaseBodyState.userSelect).toBe('');

    // Moving mouse after release must NOT continue resizing
    const widthAtRelease = (await getBox(page, '#problem-pane')).width;
    await page.mouse.move(startX - 180, startY, { steps: 5 });
    await page.waitForTimeout(50);
    const widthAfterMove = (await getBox(page, '#problem-pane')).width;
    expect(Math.abs(widthAfterMove - widthAtRelease)).toBeLessThan(2);
  });

  test('2. Right-button drag on horizontal handle resizes Code and Console and clears highlight on release', async ({ page }) => {
    await waitForWorkspaceReady(page);

    const handle = page.locator('#horizontal-split-handle');
    const initialCodeBox = await getBox(page, '#code-card');
    const initialConsoleBox = await getBox(page, '#console-card');
    const handleBox = await getBox(page, '#horizontal-split-handle');
    const startX = handleBox.x + handleBox.width / 2;
    const startY = handleBox.y + handleBox.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down({ button: 'right' });

    await expect(handle).toHaveAttribute('data-dragging', 'true');
    await expect(handle).toHaveClass(ACTIVE_ORANGE_CLASS);
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('row-resize');

    await page.mouse.move(startX, startY - 120, { steps: 10 });
    await page.waitForTimeout(50);

    const draggedCodeBox = await getBox(page, '#code-card');
    const draggedConsoleBox = await getBox(page, '#console-card');
    expect(draggedCodeBox.height).toBeLessThan(initialCodeBox.height - 80);
    expect(draggedConsoleBox.height).toBeGreaterThan(initialConsoleBox.height + 80);

    await page.mouse.up({ button: 'right' });

    await expect(handle).toHaveAttribute('data-dragging', 'false');
    await expect(handle).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    await expect(page.getByTestId('split-drag-overlay')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');

    const codeHeightAtRelease = (await getBox(page, '#code-card')).height;
    await page.mouse.move(startX, startY + 120, { steps: 5 });
    await page.waitForTimeout(50);
    expect(Math.abs((await getBox(page, '#code-card')).height - codeHeightAtRelease)).toBeLessThan(2);
  });

  test('3. Context menu is suppressed on handles and right-drag, but works normally elsewhere', async ({ page }) => {
    await waitForWorkspaceReady(page);

    await page.evaluate(() => {
      (window as any).__ctxLog = [];
      window.addEventListener(
        'contextmenu',
        (e: MouseEvent) => {
          (window as any).__ctxLog.push({
            targetId: (e.target as HTMLElement)?.id || null,
            defaultPrevented: e.defaultPrevented,
          });
        },
        false
      );
    });

    const vBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.click(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2, { button: 'right' });

    const hBox = await getBox(page, '#horizontal-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y - 60, { steps: 5 });
    await page.mouse.up({ button: 'right' });

    const handleCtxLog = await page.evaluate(() => (window as any).__ctxLog);
    for (const entry of handleCtxLog) {
      expect(entry.defaultPrevented).toBe(true);
    }

    await page.waitForTimeout(260);
    await page.evaluate(() => {
      (window as any).__ctxLog = [];
    });

    const headingBox = await getBox(page, '#problem-pane h1');
    await page.mouse.click(headingBox.x + 20, headingBox.y + 10, { button: 'right' });

    const pageCtxLog = await page.evaluate(() => (window as any).__ctxLog);
    expect(pageCtxLog.length).toBeGreaterThanOrEqual(1);
    expect(pageCtxLog[pageCtxLog.length - 1].defaultPrevented).toBe(false);

    const monacoBox = await getBox(page, '#code-card .monaco-editor');
    await page.mouse.click(monacoBox.x + 80, monacoBox.y + 40, { button: 'right' });
    await expect(page.locator('.monaco-menu')).toBeVisible({ timeout: 5000 });
  });

  test('4. Left-button drag works on both handles and respects min/max constraints', async ({ page }) => {
    await waitForWorkspaceReady(page);

    const vBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(1260, vBox.y + vBox.height / 2, { steps: 10 });
    await page.mouse.up({ button: 'left' });

    const savedX = await page.evaluate(() => parseFloat(localStorage.getItem('bugsnip_split_x') || '0'));
    expect(savedX).toBe(75);
    expect((await getBox(page, '#console-card')).width).toBeGreaterThan(250);

    const hBox = await getBox(page, '#horizontal-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(hBox.x + hBox.width / 2, 60, { steps: 10 });
    await page.mouse.up({ button: 'left' });

    const savedY = await page.evaluate(() => parseFloat(localStorage.getItem('bugsnip_split_y') || '0'));
    expect(savedY).toBe(25);
    expect((await getBox(page, '#code-card')).height).toBeGreaterThan(120);
  });

  test('5. Escape mid-drag, outside release, window blur, and tab switch end drag cleanly', async ({ page }) => {
    await waitForWorkspaceReady(page);

    const handle = page.locator('#vertical-split-handle');

    // (a) Escape mid-drag
    let hBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(hBox.x + 80, hBox.y + hBox.height / 2, { steps: 5 });
    await expect(handle).toHaveAttribute('data-dragging', 'true');
    await expect(handle).toHaveClass(ACTIVE_ORANGE_CLASS);

    await page.keyboard.press('Escape');
    await expect(handle).toHaveAttribute('data-dragging', 'false');
    await expect(handle).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    await expect(page.getByTestId('split-drag-overlay')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');

    const widthAfterEsc = (await getBox(page, '#problem-pane')).width;
    await page.mouse.move(hBox.x + 220, hBox.y + hBox.height / 2, { steps: 4 });
    await page.mouse.up({ button: 'right' });
    expect(Math.abs((await getBox(page, '#problem-pane')).width - widthAfterEsc)).toBeLessThan(2);

    // (b) Releasing mouse outside the browser window
    hBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await expect(handle).toHaveAttribute('data-dragging', 'true');
    await page.mouse.move(-50, hBox.y + hBox.height / 2, { steps: 5 });
    await page.mouse.up({ button: 'right' });
    await expect(handle).toHaveAttribute('data-dragging', 'false');
    await expect(handle).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    await expect(page.getByTestId('split-drag-overlay')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');

    // (c) Window blur mid-drag
    hBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await expect(handle).toHaveAttribute('data-dragging', 'true');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect(handle).toHaveAttribute('data-dragging', 'false');
    await expect(handle).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    await expect(page.getByTestId('split-drag-overlay')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');
    await page.mouse.up({ button: 'right' });

    // (d) Tab switch (visibilitychange hidden) mid-drag
    hBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await expect(handle).toHaveAttribute('data-dragging', 'true');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await expect(handle).toHaveAttribute('data-dragging', 'false');
    await expect(handle).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    await expect(page.getByTestId('split-drag-overlay')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');
    await page.mouse.up({ button: 'right' });
  });

  test('6. Dragging across Monaco editor does not select text or lose the drag', async ({ page }) => {
    await waitForWorkspaceReady(page);

    const vBox = await getBox(page, '#vertical-split-handle');
    const monacoBox = await getBox(page, '#code-card .monaco-editor');

    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2);
    await page.mouse.down({ button: 'left' });

    await page.mouse.move(monacoBox.x + monacoBox.width * 0.7, monacoBox.y + 80, { steps: 12 });
    await page.waitForTimeout(50);

    const selectedDuringDrag = await page.evaluate(() => window.getSelection()?.toString() || '');
    expect(selectedDuringDrag).toBe('');
    await expect(page.locator('#code-card .monaco-editor .selected-text')).toHaveCount(0);
    await expect(page.locator('#vertical-split-handle')).toHaveAttribute('data-dragging', 'true');

    await page.mouse.up({ button: 'left' });

    const savedX = await page.evaluate(() => parseFloat(localStorage.getItem('bugsnip_split_x') || '0'));
    expect(savedX).toBeGreaterThan(55);
  });

  test('7. Double-click only resets that panel to default size and toggles no mode', async ({ page }) => {
    await waitForWorkspaceReady(page);

    const vBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(vBox.x + 180, vBox.y + vBox.height / 2, { steps: 6 });
    await page.mouse.up({ button: 'right' });

    const hBox = await getBox(page, '#horizontal-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y - 120, { steps: 6 });
    await page.mouse.up({ button: 'right' });

    const customY = await page.evaluate(() => localStorage.getItem('bugsnip_split_y'));
    expect(parseFloat(customY || '64')).toBeLessThan(55);

    const vBoxAfter = await getBox(page, '#vertical-split-handle');
    await page.mouse.dblclick(vBoxAfter.x + vBoxAfter.width / 2, vBoxAfter.y + vBoxAfter.height / 2);

    await expect(page.locator('#vertical-split-handle')).toHaveAttribute('data-dragging', 'false');
    await expect(page.locator('#vertical-split-handle')).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    expect(await page.evaluate(() => localStorage.getItem('bugsnip_split_x'))).toBe('44.00');
    expect(await page.evaluate(() => localStorage.getItem('bugsnip_split_y'))).toBe(customY);

    const widthAfterReset = (await getBox(page, '#problem-pane')).width;
    await page.mouse.move(900, 400, { steps: 5 });
    await page.waitForTimeout(50);
    expect(Math.abs((await getBox(page, '#problem-pane')).width - widthAfterReset)).toBeLessThan(2);

    const hBoxAfter = await getBox(page, '#horizontal-split-handle');
    await page.mouse.dblclick(hBoxAfter.x + hBoxAfter.width / 2, hBoxAfter.y + hBoxAfter.height / 2);
    await expect(page.locator('#horizontal-split-handle')).toHaveAttribute('data-dragging', 'false');
    await expect(page.locator('#horizontal-split-handle')).not.toHaveClass(ACTIVE_ORANGE_CLASS);
    expect(await page.evaluate(() => localStorage.getItem('bugsnip_split_y'))).toBe('64.00');
  });

  test('8. Sizes persist after refresh, Monaco lays out properly, tooltip does not cover Case chips, and keyboard arrow keys work', async ({ page }) => {
    await waitForWorkspaceReady(page);

    const vBox = await getBox(page, '#vertical-split-handle');
    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(vBox.x + 150, vBox.y + vBox.height / 2, { steps: 8 });
    await page.mouse.up({ button: 'right' });

    const hBox = await getBox(page, '#horizontal-split-handle');
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y - 90, { steps: 8 });
    await page.mouse.up({ button: 'right' });

    const expectedX = await page.evaluate(() => localStorage.getItem('bugsnip_split_x'));
    const expectedY = await page.evaluate(() => localStorage.getItem('bugsnip_split_y'));
    const widthBeforeReload = (await getBox(page, '#problem-pane')).width;
    const codeHeightBeforeReload = (await getBox(page, '#code-card')).height;

    await page.reload();
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 30000 });

    expect(await page.evaluate(() => localStorage.getItem('bugsnip_split_x'))).toBe(expectedX);
    expect(await page.evaluate(() => localStorage.getItem('bugsnip_split_y'))).toBe(expectedY);
    expect(Math.abs((await getBox(page, '#problem-pane')).width - widthBeforeReload)).toBeLessThan(3);
    expect(Math.abs((await getBox(page, '#code-card')).height - codeHeightBeforeReload)).toBeLessThan(3);

    const codeCardBox = await getBox(page, '#code-card');
    const monacoGuardBox = await getBox(page, '#code-card .monaco-editor .overflow-guard');
    expect(Math.abs(monacoGuardBox.width - codeCardBox.width)).toBeLessThan(8);
    expect(Math.abs(monacoGuardBox.height - (codeCardBox.height - 62))).toBeLessThan(12);

    // Hover horizontal handle -> custom tooltip appears ABOVE console and never covers Case 1 / Case 2 chips
    const hHandle = page.locator('#horizontal-split-handle');
    await expect(hHandle).not.toHaveAttribute('title', /.+/);
    await expect(page.getByTestId('horizontal-split-tooltip')).toHaveCount(0);
    await hHandle.hover();
    const hTooltip = page.getByTestId('horizontal-split-tooltip');
    await expect(hTooltip).toBeVisible();
    await expect(hTooltip).toHaveText(TOOLTIP_TEXT);

    const hTooltipBox = await getBox(page, '[data-testid="horizontal-split-tooltip"]');
    const consoleBox = await getBox(page, '#console-card');
    expect(hTooltipBox.y + hTooltipBox.height).toBeLessThanOrEqual(consoleBox.y);

    // Case 2 chip remains clickable while handle/tooltip area is nearby
    await page.locator('#console-card button:has-text("Case 2")').click();
    await expect(page.locator('#console-card')).toContainText('3\n3 2 4\n6');

    // Hover vertical handle -> tooltip shown on left side, never over console
    const vHandle = page.locator('#vertical-split-handle');
    await expect(vHandle).not.toHaveAttribute('title', /.+/);
    await expect(page.getByTestId('vertical-split-tooltip')).toHaveCount(0);
    await vHandle.hover();
    const vTooltip = page.getByTestId('vertical-split-tooltip');
    await expect(vTooltip).toBeVisible();
    await expect(vTooltip).toHaveText(TOOLTIP_TEXT);
    const vTooltipBox = await getBox(page, '[data-testid="vertical-split-tooltip"]');
    expect(vTooltipBox.x + vTooltipBox.width).toBeLessThanOrEqual(consoleBox.x);

    // Accessibility & keyboard arrow resizing (normal + Shift)
    await expect(vHandle).toHaveAttribute('role', 'separator');
    await expect(vHandle).toHaveAttribute('aria-orientation', 'vertical');
    await expect(hHandle).toHaveAttribute('role', 'separator');
    await expect(hHandle).toHaveAttribute('aria-orientation', 'horizontal');

    const beforeKeyX = parseFloat((await page.evaluate(() => localStorage.getItem('bugsnip_split_x'))) || '44');
    await vHandle.focus();
    await page.keyboard.press('ArrowLeft');
    const afterNormalKeyX = parseFloat((await page.evaluate(() => localStorage.getItem('bugsnip_split_x'))) || '44');
    expect(afterNormalKeyX).toBeCloseTo(beforeKeyX - 2, 1);

    await page.keyboard.press('Shift+ArrowLeft');
    const afterShiftKeyX = parseFloat((await page.evaluate(() => localStorage.getItem('bugsnip_split_x'))) || '44');
    expect(afterShiftKeyX).toBeCloseTo(afterNormalKeyX - 10, 1);

    const beforeKeyY = parseFloat((await page.evaluate(() => localStorage.getItem('bugsnip_split_y'))) || '64');
    await hHandle.focus();
    await page.keyboard.press('ArrowUp');
    const afterNormalKeyY = parseFloat((await page.evaluate(() => localStorage.getItem('bugsnip_split_y'))) || '64');
    expect(afterNormalKeyY).toBeCloseTo(beforeKeyY - 2, 1);

    await page.keyboard.press('Shift+ArrowDown');
    const afterShiftKeyY = parseFloat((await page.evaluate(() => localStorage.getItem('bugsnip_split_y'))) || '64');
    expect(afterShiftKeyY).toBeCloseTo(afterNormalKeyY + 10, 1);
  });
});
