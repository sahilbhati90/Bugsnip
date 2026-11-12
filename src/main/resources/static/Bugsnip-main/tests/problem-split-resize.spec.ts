import { test, expect, type Page, type Locator } from '@playwright/test';

const TOOLTIP_TEXT = 'Hold right-click and drag to resize (double-click to reset)';

async function getBox(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Expected element to have a bounding box');
  }
  return box;
}

async function dragHandle(
  page: Page,
  handle: Locator,
  button: 'left' | 'right',
  deltaX: number,
  deltaY: number,
  options: { release?: boolean; steps?: number } = {}
) {
  const { release = true, steps = 10 } = options;
  const box = await getBox(handle);
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down({ button });
  await page.mouse.move(startX + deltaX, startY + deltaY, { steps });
  if (release) {
    await page.mouse.up({ button });
  }
}

test.describe('Problem Workspace Resizable Panels', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/problems/two-sum');
    await page.evaluate(() => {
      localStorage.removeItem('bugsnip_split_x');
      localStorage.removeItem('bugsnip_split_y');
    });
    await page.reload();
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });
  });

  test('1 & 2. Right-button drag resizes vertical and horizontal handles and clears highlight on release', async ({
    page,
  }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const horizontalHandle = page.locator('#horizontal-split-handle');
    const problemPane = page.locator('#problem-pane');
    const codeCard = page.locator('#code-card');
    const consoleCard = page.locator('#console-card');

    const initialPaneBox = await getBox(problemPane);
    const vBox = await getBox(verticalHandle);
    const vStartX = vBox.x + vBox.width / 2;
    const vStartY = vBox.y + vBox.height / 2;

    // Right-button press on vertical handle activates drag state
    await page.mouse.move(vStartX, vStartY);
    await page.mouse.down({ button: 'right' });

    await expect(verticalHandle).toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await expect(page.locator('[data-testid="split-drag-overlay"]')).toBeVisible();
    const dragStylesX = await page.evaluate(() => ({
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    }));
    expect(dragStylesX.cursor).toBe('col-resize');
    expect(dragStylesX.userSelect).toBe('none');

    // Drag right
    await page.mouse.move(vStartX + 160, vStartY, { steps: 10 });
    await page.waitForTimeout(50);
    const widerPaneBox = await getBox(problemPane);
    expect(widerPaneBox.width).toBeGreaterThan(initialPaneBox.width + 100);

    // Release right button: drag ends immediately and clears highlight & body styles
    await page.mouse.up({ button: 'right' });
    await expect(verticalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await expect(page.locator('[data-testid="split-drag-overlay"]')).not.toBeVisible();
    const postStylesX = await page.evaluate(() => ({
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    }));
    expect(postStylesX.cursor).toBe('');
    expect(postStylesX.userSelect).toBe('');

    // Moving mouse after release must NOT keep resizing
    await page.mouse.move(vStartX - 150, vStartY, { steps: 5 });
    const afterMovePaneBox = await getBox(problemPane);
    expect(Math.abs(afterMovePaneBox.width - widerPaneBox.width)).toBeLessThanOrEqual(2);

    // Horizontal handle right-button drag
    const initialCodeBox = await getBox(codeCard);
    const initialConsoleBox = await getBox(consoleCard);
    const hBox = await getBox(horizontalHandle);
    const hStartX = hBox.x + hBox.width / 2;
    const hStartY = hBox.y + hBox.height / 2;

    await page.mouse.move(hStartX, hStartY);
    await page.mouse.down({ button: 'right' });

    await expect(horizontalHandle).toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    const dragStylesY = await page.evaluate(() => ({
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    }));
    expect(dragStylesY.cursor).toBe('row-resize');
    expect(dragStylesY.userSelect).toBe('none');

    await page.mouse.move(hStartX, hStartY - 120, { steps: 10 });
    await page.waitForTimeout(50);
    const shorterCodeBox = await getBox(codeCard);
    const tallerConsoleBox = await getBox(consoleCard);
    expect(shorterCodeBox.height).toBeLessThan(initialCodeBox.height - 80);
    expect(tallerConsoleBox.height).toBeGreaterThan(initialConsoleBox.height + 80);

    await page.mouse.up({ button: 'right' });
    await expect(horizontalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await page.mouse.move(hStartX, hStartY + 150, { steps: 5 });
    const afterMoveCodeBox = await getBox(codeCard);
    expect(Math.abs(afterMoveCodeBox.height - shorterCodeBox.height)).toBeLessThanOrEqual(2);
  });

  test('3. Context menu is suppressed on handles and post-drag, but works elsewhere on the page', async ({
    page,
  }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const horizontalHandle = page.locator('#horizontal-split-handle');
    const problemPane = page.locator('#problem-pane');

    // Capture contextmenu events in bubble phase on document & capture phase on window
    await page.evaluate(() => {
      (window as any).__ctxLog = [];
      window.addEventListener(
        'contextmenu',
        (e) => {
          // Record after current dispatch tick so defaultPrevented reflects listeners
          const target = e.target as HTMLElement | null;
          const entry = {
            targetId: target?.id || target?.tagName || 'unknown',
            defaultPrevented: false,
            stoppedPropagation: true,
          };
          (window as any).__ctxLog.push(entry);
          setTimeout(() => {
            entry.defaultPrevented = e.defaultPrevented;
          }, 0);
        },
        { capture: true }
      );
      document.addEventListener('contextmenu', () => {
        const log = (window as any).__ctxLog;
        if (log.length > 0) {
          log[log.length - 1].stoppedPropagation = false;
        }
      });
    });

    // Quick right-click on vertical handle
    const vBox = await getBox(verticalHandle);
    await page.mouse.click(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2, { button: 'right' });

    // Right-drag horizontal handle and release off the handle over the console area
    await dragHandle(page, horizontalHandle, 'right', 30, 50);

    // Wait > 200ms so the post-drag guard clears
    await page.waitForTimeout(300);

    // Right-click on the problem description title (outside handles)
    const heading = problemPane.getByRole('heading', { name: /Two Sum/ });
    const headingBox = await getBox(heading);
    await page.mouse.click(headingBox.x + 20, headingBox.y + 10, { button: 'right' });
    await page.waitForTimeout(50);

    const ctxLog = await page.evaluate(() => (window as any).__ctxLog);
    expect(ctxLog.length).toBeGreaterThanOrEqual(3);

    // Handle events were suppressed
    expect(ctxLog[0].defaultPrevented || ctxLog[0].stoppedPropagation).toBe(true);
    expect(ctxLog[1].defaultPrevented || ctxLog[1].stoppedPropagation).toBe(true);

    // Normal page context menu was NOT suppressed
    const lastEntry = ctxLog[ctxLog.length - 1];
    expect(lastEntry.defaultPrevented).toBe(false);
    expect(lastEntry.stoppedPropagation).toBe(false);
  });

  test('4. Left-button drag also works on both handles', async ({ page }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const horizontalHandle = page.locator('#horizontal-split-handle');
    const problemPane = page.locator('#problem-pane');
    const codeCard = page.locator('#code-card');

    const initialPaneBox = await getBox(problemPane);
    await dragHandle(page, verticalHandle, 'left', -120, 0);
    await expect(verticalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    const narrowerPaneBox = await getBox(problemPane);
    expect(narrowerPaneBox.width).toBeLessThan(initialPaneBox.width - 80);

    const initialCodeBox = await getBox(codeCard);
    await dragHandle(page, horizontalHandle, 'left', 0, -90);
    await expect(horizontalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    const shorterCodeBox = await getBox(codeCard);
    expect(shorterCodeBox.height).toBeLessThan(initialCodeBox.height - 60);
  });

  test('5. Mouse release outside window, window blur, tab switch, pointercancel, and Escape end drag cleanly', async ({
    page,
  }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const horizontalHandle = page.locator('#horizontal-split-handle');
    const problemPane = page.locator('#problem-pane');

    // A) Release outside browser window
    const vBox = await getBox(verticalHandle);
    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(-60, 300, { steps: 5 });
    await page.mouse.up({ button: 'right' });

    await expect(verticalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await expect(page.locator('[data-testid="split-drag-overlay"]')).not.toBeVisible();
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');

    const widthAfterOutsideRelease = (await getBox(problemPane)).width;
    await page.mouse.move(700, 300, { steps: 5 });
    expect(Math.abs((await getBox(problemPane)).width - widthAfterOutsideRelease)).toBeLessThanOrEqual(2);

    // B) Window blur mid-drag
    await dragHandle(page, verticalHandle, 'right', 60, 0, { release: false });
    await expect(verticalHandle).toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect(verticalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await expect(page.locator('[data-testid="split-drag-overlay"]')).not.toBeVisible();
    await page.mouse.up({ button: 'right' });

    // C) Tab switch (visibilitychange with document.hidden = true) mid-drag
    await dragHandle(page, horizontalHandle, 'right', 0, -40, { release: false });
    await expect(horizontalHandle).toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    });
    await expect(horizontalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await expect(page.locator('[data-testid="split-drag-overlay"]')).not.toBeVisible();
    await page.mouse.up({ button: 'right' });

    // D) Escape key mid-drag
    await dragHandle(page, verticalHandle, 'right', 50, 0, { release: false });
    await expect(verticalHandle).toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await page.keyboard.press('Escape');
    await expect(verticalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await expect(page.locator('[data-testid="split-drag-overlay"]')).not.toBeVisible();
    expect(await page.evaluate(() => document.body.style.userSelect)).toBe('');
    await page.mouse.up({ button: 'right' });

    // E) pointercancel mid-drag
    await page.evaluate(() => {
      (window as unknown as { __lastPointerId?: number }).__lastPointerId = undefined;
      window.addEventListener(
        'pointerdown',
        (ev) => {
          (window as unknown as { __lastPointerId?: number }).__lastPointerId = ev.pointerId;
        },
        { capture: true, once: true },
      );
    });
    await dragHandle(page, horizontalHandle, 'right', 0, -40, { release: false });
    await expect(horizontalHandle).toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await page.evaluate(() => {
      const pointerId = (window as unknown as { __lastPointerId?: number }).__lastPointerId ?? 1;
      window.dispatchEvent(new PointerEvent('pointercancel', { pointerId, bubbles: true }));
    });
    await expect(horizontalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await expect(page.locator('[data-testid="split-drag-overlay"]')).not.toBeVisible();
    expect(await page.evaluate(() => document.body.style.cursor)).toBe('');
    expect(await page.evaluate(() => document.body.style.userSelect)).toBe('');
    await page.mouse.up({ button: 'right' });
  });

  test('6. Dragging across the Monaco editor does not select text or drop the drag', async ({ page }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const problemPane = page.locator('#problem-pane');
    const monaco = page.locator('#code-card .monaco-editor').first();

    const initialPaneBox = await getBox(problemPane);
    const vBox = await getBox(verticalHandle);
    const monacoBox = await getBox(monaco);

    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2);
    await page.mouse.down({ button: 'right' });

    // Drag right across the middle of the Monaco editor text area
    await page.mouse.move(monacoBox.x + monacoBox.width * 0.75, monacoBox.y + monacoBox.height * 0.5, {
      steps: 15,
    });
    await page.waitForTimeout(50);

    // Drag remained active and resized all the way across Monaco
    await expect(verticalHandle).toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    const resizedPaneBox = await getBox(problemPane);
    expect(resizedPaneBox.width).toBeGreaterThan(initialPaneBox.width + 150);

    // No text selected in page or Monaco
    const selectionText = await page.evaluate(() => window.getSelection()?.toString() || '');
    expect(selectionText).toBe('');
    await expect(page.locator('#code-card .monaco-editor .selected-text')).toHaveCount(0);

    await page.mouse.up({ button: 'right' });
    await expect(verticalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);

    // Wait past contextmenu guard and verify Monaco did NOT open its context menu
    await page.waitForTimeout(100);
    await expect(page.locator('.monaco-editor .context-view .monaco-menu')).toHaveCount(0);
  });

  test('7. Double-click resets only that handle to default size with no mode toggle', async ({ page }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const horizontalHandle = page.locator('#horizontal-split-handle');
    const problemPane = page.locator('#problem-pane');
    const codeCard = page.locator('#code-card');

    const defaultPaneBox = await getBox(problemPane);
    const defaultCodeBox = await getBox(codeCard);

    // Move both handles away from default
    await dragHandle(page, verticalHandle, 'right', 160, 0);
    await dragHandle(page, horizontalHandle, 'right', 0, -120);

    const movedPaneBox = await getBox(problemPane);
    const movedCodeBox = await getBox(codeCard);
    expect(movedPaneBox.width).toBeGreaterThan(defaultPaneBox.width + 100);
    expect(movedCodeBox.height).toBeLessThan(defaultCodeBox.height - 80);

    // Double-click vertical handle -> resets X only, Y stays moved
    await verticalHandle.dblclick();
    await page.waitForTimeout(50);
    const resetPaneBox = await getBox(problemPane);
    const stillMovedCodeBox = await getBox(codeCard);
    expect(Math.abs(resetPaneBox.width - defaultPaneBox.width)).toBeLessThanOrEqual(4);
    expect(Math.abs(stillMovedCodeBox.height - movedCodeBox.height)).toBeLessThanOrEqual(4);

    // No active mode toggle after double-click
    await expect(verticalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);
    await page.mouse.move(resetPaneBox.x + 700, 300, { steps: 5 });
    expect(Math.abs((await getBox(problemPane)).width - resetPaneBox.width)).toBeLessThanOrEqual(2);

    // Double-click horizontal handle -> resets Y only
    await horizontalHandle.dblclick();
    await page.waitForTimeout(50);
    const resetCodeBox = await getBox(codeCard);
    expect(Math.abs(resetCodeBox.height - defaultCodeBox.height)).toBeLessThanOrEqual(4);
    await expect(horizontalHandle).not.toHaveClass(/(^|\s)bg-\[#ff5722\](\s|$)/);

    const saved = await page.evaluate(() => ({
      x: localStorage.getItem('bugsnip_split_x'),
      y: localStorage.getItem('bugsnip_split_y'),
    }));
    expect(parseFloat(saved.x || '0')).toBe(44);
    expect(parseFloat(saved.y || '0')).toBe(64);
  });

  test('8. Sizes persist on drag end (not during move), restore on refresh, and Monaco lays out properly', async ({
    page,
  }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const horizontalHandle = page.locator('#horizontal-split-handle');
    const problemPane = page.locator('#problem-pane');
    const codeCard = page.locator('#code-card');

    // Spy on localStorage.setItem calls for split keys
    await page.evaluate(() => {
      const origSetItem = Storage.prototype.setItem;
      (window as any).__splitWrites = [];
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key === 'bugsnip_split_x' || key === 'bugsnip_split_y') {
          (window as any).__splitWrites.push({ key, value });
        }
        return origSetItem.call(this, key, value);
      };
    });

    // Start dragging vertical handle, move multiple times BEFORE releasing
    const vBox = await getBox(verticalHandle);
    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(vBox.x + 80, vBox.y + 100, { steps: 5 });
    await page.mouse.move(vBox.x + 180, vBox.y + 100, { steps: 5 });

    // While drag is in progress, localStorage must NOT have been written yet
    const writesMidDrag = await page.evaluate(() => (window as any).__splitWrites.length);
    expect(writesMidDrag).toBe(0);

    await page.mouse.up({ button: 'right' });
    const writesAfterRelease = await page.evaluate(() => (window as any).__splitWrites);
    expect(writesAfterRelease.length).toBe(1);
    expect(writesAfterRelease[0].key).toBe('bugsnip_split_x');

    // Drag horizontal handle too
    await dragHandle(page, horizontalHandle, 'right', 0, -100);

    const beforeReloadPane = await getBox(problemPane);
    const beforeReloadCode = await getBox(codeCard);

    // Monaco fills the resized editor container accurately
    const monacoBefore = await getBox(page.locator('#code-card .monaco-editor').first());
    expect(Math.abs(monacoBefore.width - (beforeReloadCode.width - 2))).toBeLessThanOrEqual(8);

    // Reload page and confirm sizes & Monaco layout persist
    await page.reload();
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    const afterReloadPane = await getBox(problemPane);
    const afterReloadCode = await getBox(codeCard);
    expect(Math.abs(afterReloadPane.width - beforeReloadPane.width)).toBeLessThanOrEqual(4);
    expect(Math.abs(afterReloadCode.height - beforeReloadCode.height)).toBeLessThanOrEqual(4);

    const monacoAfter = await getBox(page.locator('#code-card .monaco-editor').first());
    expect(Math.abs(monacoAfter.width - (afterReloadCode.width - 2))).toBeLessThanOrEqual(8);
  });

  test('9. Custom tooltip does not cover Case 1/2 chips, keyboard arrow resizing works, and bounds/collapse hold', async ({
    page,
  }) => {
    const verticalHandle = page.locator('#vertical-split-handle');
    const horizontalHandle = page.locator('#horizontal-split-handle');
    const problemPane = page.locator('#problem-pane');
    const codeCard = page.locator('#code-card');
    const consoleCard = page.locator('#console-card');

    // No native title attribute on handles
    await expect(verticalHandle).not.toHaveAttribute('title', /.+/);
    await expect(horizontalHandle).not.toHaveAttribute('title', /.+/);

    // Tooltip is hidden until hovered
    await expect(page.locator('[data-testid="horizontal-split-tooltip"]')).toHaveCount(0);

    // Hovering horizontal handle shows custom tooltip ABOVE handle, not covering Case 1 / Case 2 chips
    await horizontalHandle.hover();
    const hTooltip = page.locator('[data-testid="horizontal-split-tooltip"]');
    await expect(hTooltip).toBeVisible();
    await expect(hTooltip).toHaveText(TOOLTIP_TEXT);

    const tooltipBox = await getBox(hTooltip);
    const hBox = await getBox(horizontalHandle);
    const case1Box = await getBox(consoleCard.locator('button:has-text("Case 1")'));
    const case2Box = await getBox(consoleCard.locator('button:has-text("Case 2")'));
    expect(tooltipBox.y + tooltipBox.height).toBeLessThanOrEqual(hBox.y + 2);
    expect(tooltipBox.y + tooltipBox.height).toBeLessThan(case1Box.y);
    expect(tooltipBox.y + tooltipBox.height).toBeLessThan(case2Box.y);

    // Case 1 / Case 2 chips remain directly clickable
    await consoleCard.locator('button:has-text("Case 2")').click();
    await expect(consoleCard.locator('text=3\n3 2 4\n6')).toBeVisible();

    // Keyboard accessibility: focusable separators with arrow & Shift+arrow steps
    await expect(verticalHandle).toHaveAttribute('role', 'separator');
    await expect(verticalHandle).toHaveAttribute('aria-orientation', 'vertical');
    await expect(horizontalHandle).toHaveAttribute('role', 'separator');
    await expect(horizontalHandle).toHaveAttribute('aria-orientation', 'horizontal');

    const widthBeforeKey = (await getBox(problemPane)).width;
    await verticalHandle.focus();
    await page.keyboard.press('Shift+ArrowRight');
    const widthAfterShiftRight = (await getBox(problemPane)).width;
    expect(widthAfterShiftRight).toBeGreaterThan(widthBeforeKey + 60);
    await expect(verticalHandle).toHaveAttribute('aria-valuenow', '54');

    const codeHeightBeforeKey = (await getBox(codeCard)).height;
    await horizontalHandle.focus();
    await page.keyboard.press('Shift+ArrowUp');
    const codeHeightAfterShiftUp = (await getBox(codeCard)).height;
    expect(codeHeightAfterShiftUp).toBeLessThan(codeHeightBeforeKey - 40);
    await expect(horizontalHandle).toHaveAttribute('aria-valuenow', '54');

    // Min/max clamping prevents collapsing panels to 0
    await dragHandle(page, verticalHandle, 'right', -1000, 0);
    expect((await getBox(problemPane)).width).toBeGreaterThan(200);
    await dragHandle(page, verticalHandle, 'right', 1500, 0);
    expect((await getBox(codeCard)).width).toBeGreaterThan(200);

    // Collapse/expand chevron still works
    const collapseBtn = consoleCard.locator('button[aria-label="Toggle Console collapse"]');
    await collapseBtn.click();
    expect((await getBox(consoleCard)).height).toBeLessThanOrEqual(40);
    await collapseBtn.click();
    expect((await getBox(consoleCard)).height).toBeGreaterThan(80);

    // Mobile layout has no visible handles
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(verticalHandle).not.toBeVisible();
    await expect(horizontalHandle).not.toBeVisible();
  });
});
