import { test, expect } from '@playwright/test';

test.describe('Problems and Execution Feature', () => {
  test('Problem list page loads all 9 seeded problems and filters work', async ({ page }) => {
    await page.goto('/problems');

    // Check title and header stats
    await expect(page.locator('h1.page-title')).toHaveText('Coding Problems');
    await expect(page.locator('#stat-total')).toHaveText('9');
    await expect(page.locator('#stat-easy')).toHaveText('4');
    await expect(page.locator('#stat-medium')).toHaveText('3');
    await expect(page.locator('#stat-hard')).toHaveText('2');

    // Check table rows
    const rows = page.locator('#problems-tbody tr.problem-row');
    await expect(rows).toHaveCount(9);

    // Verify problem titles
    await expect(page.locator('text=Two Sum')).toBeVisible();
    await expect(page.locator('text=Reverse a String')).toBeVisible();
    await expect(page.locator('text=Valid Parentheses')).toBeVisible();
    await expect(page.locator('text=Palindrome Number')).toBeVisible();
    await expect(page.locator('text=Maximum Subarray')).toBeVisible();
    await expect(page.locator('text=Container With Most Water')).toBeVisible();
    await expect(page.locator('text=Coin Change')).toBeVisible();
    await expect(page.locator('text=Trapping Rain Water')).toBeVisible();
    await expect(page.locator('text=Sliding Window Maximum')).toBeVisible();

    // Test Search Box
    const searchInput = page.locator('#problem-search-input');
    await searchInput.fill('subarray');
    await expect(page.locator('#problems-tbody tr.problem-row:visible')).toHaveCount(1);
    await expect(page.locator('text=Maximum Subarray')).toBeVisible();

    // Clear search
    await searchInput.fill('');
    await expect(page.locator('#problems-tbody tr.problem-row:visible')).toHaveCount(9);

    // Test Difficulty Filter: Medium (3 problems)
    await page.locator('#difficulty-filters button[data-difficulty="MEDIUM"]').click();
    await expect(page.locator('#problems-tbody tr.problem-row:visible')).toHaveCount(3);
    await expect(page.locator('text=Maximum Subarray')).toBeVisible();
    await expect(page.locator('text=Container With Most Water')).toBeVisible();
    await expect(page.locator('text=Coin Change')).toBeVisible();

    // Test Difficulty Filter: Hard (2 problems)
    await page.locator('#difficulty-filters button[data-difficulty="HARD"]').click();
    await expect(page.locator('#problems-tbody tr.problem-row:visible')).toHaveCount(2);
    await expect(page.locator('text=Trapping Rain Water')).toBeVisible();
    await expect(page.locator('text=Sliding Window Maximum')).toBeVisible();

    // Test Difficulty Filter: Easy (4 problems)
    await page.locator('#difficulty-filters button[data-difficulty="EASY"]').click();
    await expect(page.locator('#problems-tbody tr.problem-row:visible')).toHaveCount(4);

    // Test Filter: All
    await page.locator('#difficulty-filters button[data-difficulty="ALL"]').click();
    await expect(page.locator('#problems-tbody tr.problem-row:visible')).toHaveCount(9);
  });

  test('Problem detail page loads description, constraints, and editor panel', async ({ page }) => {
    await page.goto('/problems/two-sum');

    // Verify title and difficulty badge
    await expect(page.getByRole('heading', { name: /Two Sum/ })).toBeVisible();
    await expect(page.locator('text=EASY').first()).toBeVisible();
    await expect(page.locator('text=Array').first()).toBeVisible();
    await expect(page.locator('text=Hash Table').first()).toBeVisible();

    // Verify constraints card
    await expect(page.locator('text=Constraints')).toBeVisible();

    // Verify language dropdown options
    const languageSelect = page.locator('#language-select');
    await expect(languageSelect).toBeVisible();
    await expect(languageSelect.locator('option')).toHaveCount(4);

    // Verify Monaco editor container is present
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    // Verify Run Code button is visible
    const runBtn = page.locator('button:has-text("Run Code")');
    await expect(runBtn).toBeVisible();

    // Clicking Run Code when unauthenticated should redirect to /login?next=/problems/two-sum
    await runBtn.click();
    await expect(page).toHaveURL(/\/login\?next=%2Fproblems%2Ftwo-sum/);
  });

  test('Logged-in user running code displays results panel, test case tabs, and status', async ({ page, context }) => {
    // Mock authentication endpoint /api/me
    await page.route('**/api/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 10, name: 'RunTester', email: 'runtester@example.com' }),
      });
    });

    // Mock successful run response
    await page.route('**/api/problems/two-sum/run', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          allPassed: true,
          status: 'Accepted',
          compileOutput: null,
          totalPassed: 2,
          totalCases: 2,
          testCases: [
            {
              testCaseId: 1,
              orderIndex: 0,
              input: '4\n2 7 11 15\n9',
              expectedOutput: '0 1',
              actualOutput: '0 1\n',
              status: 'Accepted',
              passed: true,
              time: '0.012 s',
              memory: '3.71 MB',
            },
            {
              testCaseId: 2,
              orderIndex: 1,
              input: '3\n3 2 4\n6',
              expectedOutput: '1 2',
              actualOutput: '1 2\n',
              status: 'Accepted',
              passed: true,
              time: '0.011 s',
              memory: '3.08 MB',
            },
          ],
        }),
      });
    });

    await page.goto('/problems/two-sum');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    const runBtn = page.locator('button:has-text("Run Code")');
    await runBtn.click();

    // Verify Results panel shows Accepted
    await expect(page.locator('text=Accepted (2/2 passed)')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('button:has-text("Case 1")')).toBeVisible();
    await expect(page.locator('button:has-text("Case 2")')).toBeVisible();
    await expect(page.locator('text=0 1').first()).toBeVisible();
  });

  test('Displays Wrong Answer with expected vs actual output', async ({ page }) => {
    await page.route('**/api/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 10, name: 'RunTester', email: 'runtester@example.com' }),
      });
    });

    await page.route('**/api/problems/two-sum/run', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          allPassed: false,
          status: 'Wrong Answer',
          compileOutput: null,
          totalPassed: 0,
          totalCases: 2,
          testCases: [
            {
              testCaseId: 1,
              orderIndex: 0,
              input: '4\n2 7 11 15\n9',
              expectedOutput: '0 1',
              actualOutput: '99 99\n',
              status: 'Wrong Answer',
              passed: false,
              time: '0.013 s',
              memory: '3.14 MB',
            },
            {
              testCaseId: 2,
              orderIndex: 1,
              input: '3\n3 2 4\n6',
              expectedOutput: '1 2',
              actualOutput: '99 99\n',
              status: 'Wrong Answer',
              passed: false,
              time: '0.014 s',
              memory: '3.14 MB',
            },
          ],
        }),
      });
    });

    await page.goto('/problems/two-sum');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    await page.locator('button:has-text("Run Code")').click();

    await expect(page.locator('text=Wrong Answer (0/2 passed)')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Expected Output:')).toBeVisible();
    await expect(page.locator('text=Your Output:')).toBeVisible();
    await expect(page.locator('text=99 99')).toBeVisible();
  });

  test('Displays Compilation Error output', async ({ page }) => {
    await page.route('**/api/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 10, name: 'RunTester', email: 'runtester@example.com' }),
      });
    });

    await page.route('**/api/problems/two-sum/run', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          allPassed: false,
          status: 'Compilation Error',
          compileOutput: 'error: syntax error at line 5',
          totalPassed: 0,
          totalCases: 2,
          testCases: [],
        }),
      });
    });

    await page.goto('/problems/two-sum');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    await page.locator('button:has-text("Run Code")').click();

    await expect(page.locator('text=Compilation Error')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Compiler Output:')).toBeVisible();
    await expect(page.locator('text=error: syntax error at line 5')).toBeVisible();
  });

  test('Displays Judge0 Service Unavailable friendly message', async ({ page }) => {
    await page.route('**/api/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 10, name: 'RunTester', email: 'runtester@example.com' }),
      });
    });

    await page.route('**/api/problems/two-sum/run', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 503,
          errorCode: 'JUDGE0_UNAVAILABLE',
          message: 'Code execution service is temporarily unavailable.',
        }),
      });
    });

    await page.goto('/problems/two-sum');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 15000 });

    await page.locator('button:has-text("Run Code")').click();

    await expect(page.locator('text=Judge0 Service Unavailable')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Code execution service is temporarily unavailable.')).toBeVisible();
  });
});