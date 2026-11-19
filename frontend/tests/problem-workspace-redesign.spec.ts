import { test, expect } from '@playwright/test';

test.describe('Problem Workspace Redesign Verification', () => {
  test('Top bar navigation: Prev, Next, Random, Problem List', async ({ page }) => {
    await page.goto('/problems/two-sum');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    // Problem 1 Two Sum: Prev button disabled, Next button enabled
    const prevBtn = page.locator('button[aria-label="Previous Problem"]');
    const nextBtn = page.locator('button[aria-label="Next Problem"]');
    const randomBtn = page.locator('button[aria-label="Pick Random Problem"]');
    const problemListLink = page.locator('a[title="Return to Problem List"]');

    await expect(prevBtn).toBeDisabled();
    await expect(nextBtn).toBeEnabled();
    await expect(randomBtn).toBeVisible();
    await expect(problemListLink).toBeVisible();

    // Click Next Problem -> Should navigate to reverse-a-string
    await nextBtn.click();
    await expect(page).toHaveURL(/\/problems\/reverse-a-string/);
    await expect(page.getByRole('heading', { name: /Reverse a String/ })).toBeVisible();

    // In Reverse a String: Prev button should now be enabled
    await expect(page.locator('button[aria-label="Previous Problem"]')).toBeEnabled();

    // Click Prev Problem -> Should navigate back to two-sum
    await page.locator('button[aria-label="Previous Problem"]').click();
    await expect(page).toHaveURL(/\/problems\/two-sum/);
    await expect(page.getByRole('heading', { name: /Two Sum/ })).toBeVisible();
  });

  test('Left panel: tabs, markdown rendering, copy link', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/problems/two-sum');

    const pane = page.locator('#problem-pane');

    // Description tab is active
    await expect(pane.locator('button:has-text("Description")')).toBeVisible();

    // Editorial tab removed, Solutions is disabled ("Coming soon"), Submissions is enabled
    await expect(pane.locator('button:has-text("Editorial")')).not.toBeVisible();
    await expect(pane.locator('button:has-text("Solutions")')).toBeDisabled();
    await expect(pane.locator('button:has-text("Submissions")')).toBeEnabled();

    // Submissions tab works: clicking it shows empty state or sign-in state
    await pane.locator('button:has-text("Submissions")').click();
    await expect(pane.locator('text=Sign in to view submissions')).toBeVisible();

    // Switch back to Description
    await pane.locator('button:has-text("Description")').click();
    await expect(pane.getByRole('heading', { name: /Two Sum/ })).toBeVisible();

    // Copy Share Link button works
    const shareBtn = pane.locator('button:has-text("Share Link")');
    await expect(shareBtn).toBeVisible();
    await shareBtn.click();
    await expect(pane.locator('button:has-text("Link Copied!")')).toBeVisible();
  });

  test('Code card: language dropdown, format, reset modal, fullscreen, and autosave indicator', async ({ page }) => {
    await page.goto('/problems/two-sum');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    const codeCard = page.locator('#code-card');

    // Language dropdown
    const langSelect = codeCard.locator('#language-select');
    await expect(langSelect).toBeVisible();
    await expect(langSelect).toHaveValue('python');

    // Switch to JavaScript
    await langSelect.selectOption('javascript');
    await expect(langSelect).toHaveValue('javascript');

    // Autosave indicator shows Saved
    await expect(codeCard.locator('text=Saved')).toBeVisible();

    // Cursor position shows Ln 1, Col 1
    await expect(codeCard.getByText(/Ln \d+, Col \d+/)).toBeVisible();

    // Reset button opens confirmation dialog
    const resetBtn = codeCard.locator('button[aria-label="Reset to starter code"]');
    await resetBtn.click();
    await expect(page.getByRole('heading', { name: /Reset Starter Code/i })).toBeVisible();

    // Cancel reset
    await page.locator('button:has-text("Cancel")').click();
    await expect(page.getByRole('heading', { name: /Reset Starter Code/i })).not.toBeVisible();

    // Fullscreen toggle
    const fullscreenBtn = codeCard.locator('button[aria-label="Full Screen"]');
    await fullscreenBtn.click();
    await expect(codeCard.locator('button[aria-label="Exit Full Screen"]')).toBeVisible();

    // Press Escape to exit fullscreen
    await page.keyboard.press('Escape');
    await expect(codeCard.locator('button[aria-label="Full Screen"]')).toBeVisible();
  });

  test('Console card: testcase chips and collapse toggle', async ({ page }) => {
    await page.goto('/problems/two-sum');

    const consoleCard = page.locator('#console-card');

    // Sample Cases chips
    await expect(consoleCard.locator('button:has-text("Case 1")')).toBeVisible();
    await expect(consoleCard.locator('button:has-text("Case 2")')).toBeVisible();

    // Case 1 input is visible
    await expect(consoleCard.locator('text=4\n2 7 11 15\n9')).toBeVisible();

    // Click Case 2 chip
    await consoleCard.locator('button:has-text("Case 2")').click();
    await expect(consoleCard.locator('text=3\n3 2 4\n6')).toBeVisible();

    // Test Result tab shows empty state initially
    await consoleCard.locator('button:has-text("Test Result")').click();
    await expect(consoleCard.getByText(/You must run (or submit )?your code first/i)).toBeVisible();

    // Collapse toggle
    const collapseBtn = consoleCard.locator('button[title*="Collapse Console"], button[title*="Expand Console"]');
    await collapseBtn.click();
    // Expand again
    await collapseBtn.click();
  });

  test('Dark-only canvas & Submit button validation for unauthenticated user', async ({ page }) => {
    await page.goto('/problems/two-sum');

    // Dark-only canvas: theme toggle button must NOT be present
    const themeBtn = page.locator('button[aria-label="Toggle Theme"]');
    await expect(themeBtn).not.toBeVisible();

    // Verify brand logo is visible and links to homepage
    const brandLogo = page.locator('a[aria-label="Bugsnip Home"]');
    await expect(brandLogo).toBeVisible();
    await expect(brandLogo).toHaveAttribute('href', '/');

    // Submit button is visible and enabled
    const submitBtn = page.locator('button:has-text("Submit")');
    await expect(submitBtn).toBeVisible();
    await expect(submitBtn).toBeEnabled();

    // Clicking Submit while unauthenticated redirects to login with next param
    await submitBtn.click();
    await expect(page).toHaveURL(/\/login\?next=%2Fproblems%2Ftwo-sum/);
  });

  test('Authenticated Submit flow: executes all test cases and shows result', async ({ page }) => {
    await page.route('**/api/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 10, name: 'RunTester', email: 'runtester@example.com' }),
      });
    });

    await page.route('**/api/problems/two-sum/submissions', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 101,
            language: 'python',
            verdict: 'ACCEPTED',
            passedCount: 5,
            totalCount: 5,
            runtimeMs: 14,
            memoryKb: 3800,
            createdAt: new Date().toISOString(),
          },
        ]),
      });
    });

    await page.route('**/api/problems/two-sum/submit', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 101,
          verdict: 'ACCEPTED',
          passedCount: 5,
          totalCount: 5,
          runtimeMs: 14,
          memoryKb: 3800,
          errorMessage: null,
          failedCaseNumber: null,
          failedCaseIsSample: null,
          sampleTestCaseResult: null,
        }),
      });
    });

    await page.goto('/problems/two-sum');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    const submitBtn = page.locator('button:has-text("Submit")');
    await submitBtn.click();

    // Verify submit result in Test Result tab
    await expect(page.locator('text=Accepted')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('5/5 test cases passed')).toBeVisible();

    // Open Submissions tab in left panel
    const pane = page.locator('#problem-pane');
    await pane.locator('button:has-text("Submissions")').click();
    await expect(pane.locator('text=Accepted').first()).toBeVisible();
    await expect(pane.getByText(/5\/5/)).toBeVisible();
  });

  test('Responsive mobile layout: description, code, and console tabs switcher', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/problems/two-sum');

    // Mobile tabs switcher is visible
    const descTab = page.locator('button[data-mobile-tab="description"]');
    const codeTab = page.locator('button[data-mobile-tab="code"]');
    const consoleTab = page.locator('button[data-mobile-tab="console"]');

    await expect(descTab).toBeVisible();
    await expect(codeTab).toBeVisible();
    await expect(consoleTab).toBeVisible();

    // Switch to Description
    await descTab.click();
    await expect(page.locator('#problem-pane')).toBeVisible();

    // Switch to Code
    await codeTab.click();
    await expect(page.locator('#code-card')).toBeVisible();

    // Switch to Console
    await consoleTab.click();
    await expect(page.locator('#console-card')).toBeVisible();
  });
});
