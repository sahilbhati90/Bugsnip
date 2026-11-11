import { test, expect } from '@playwright/test';

test.describe('Client Tools: Text Comparison & Markdown Suite', () => {
  test.describe('1. Text & Code Diff Checker (/dev/diff-checker)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/diff-checker');
      await page.waitForLoadState('networkidle');
    });

    test('TC-DIFF-1: Side-by-side diff comparison highlights additions and deletions', async ({ page }) => {
      const origText = page.locator('#text-original');
      const modText = page.locator('#text-modified');
      const splitContainer = page.locator('#diff-split-container');
      const metricAdded = page.locator('#metric-added');

      await origText.fill('const count = 10;\nconst name = "Alice";');
      await modText.fill('const count = 15;\nconst name = "Alice";\nconst active = true;');

      await expect(splitContainer).toBeVisible();
      await expect(metricAdded).not.toHaveText('+0');
    });

    test('TC-DIFF-2: Swap Panels button exchanges original and modified content', async ({ page }) => {
      const origText = page.locator('#text-original');
      const modText = page.locator('#text-modified');
      const swapBtn = page.locator('#swap-inputs-btn');

      await origText.fill('Left Content');
      await modText.fill('Right Content');
      await swapBtn.click();

      expect(await origText.inputValue()).toBe('Right Content');
      expect(await modText.inputValue()).toBe('Left Content');
    });

    test('TC-DIFF-3: Clear All button resets both panels', async ({ page }) => {
      const origText = page.locator('#text-original');
      const modText = page.locator('#text-modified');
      const clearBtn = page.locator('#clear-all-btn');

      await origText.fill('To be cleared');
      await modText.fill('Also to be cleared');
      await clearBtn.click();

      expect(await origText.inputValue()).toBe('');
      expect(await modText.inputValue()).toBe('');
    });
  });

  test.describe('2. Code / HTML to Markdown Converter (/dev/html-to-markdown)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/html-to-markdown');
      await page.waitForLoadState('networkidle');
    });

    test('TC-H2M-1: Transform HTML elements into clean Markdown syntax', async ({ page }) => {
      const htmlInput = page.locator('#htm-html-input');
      const mdOutput = page.locator('#htm-md-output');

      const rawHtml = '<h1>Bugsnip Suite</h1><p>Online <strong>developer</strong> utilities.</p><ul><li>Fast</li><li>Private</li></ul>';
      await htmlInput.fill(rawHtml);

      await expect(mdOutput).not.toBeEmpty();
      const output = await mdOutput.inputValue();
      expect(output).toContain('# Bugsnip Suite');
      expect(output).toContain('**developer**');
      expect(output).toMatch(/[-*]\s+Fast/);
    });

    test('TC-H2M-2: Strip <script> and <style> tags prevents XSS and styling garbage', async ({ page }) => {
      const htmlInput = page.locator('#htm-html-input');
      const mdOutput = page.locator('#htm-md-output');

      const scriptHtml = '<h2>Title</h2><script>alert("hack");</script><p>Clean content</p>';
      await htmlInput.fill(scriptHtml);

      const output = await mdOutput.inputValue();
      expect(output).not.toContain('alert');
      expect(output).toContain('## Title');
      expect(output).toContain('Clean content');
    });

    test('TC-H2M-3: Clear button resets HTML input and Markdown output', async ({ page }) => {
      const htmlInput = page.locator('#htm-html-input');
      const mdOutput = page.locator('#htm-md-output');
      const clearBtn = page.locator('#htm-clear-btn');

      await htmlInput.fill('<p>Temporary</p>');
      await clearBtn.click();

      expect(await htmlInput.inputValue()).toBe('');
      expect(await mdOutput.inputValue()).toBe('');
    });
  });

  test.describe('3. Readme.md Previewer & Generator (/dev/readme-generator)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/readme-generator');
      await page.waitForLoadState('networkidle');
    });

    test('TC-RM-1: Live markdown editor updates side-by-side preview', async ({ page }) => {
      const editor = page.locator('#rg-editor');
      const preview = page.locator('#rg-preview');

      await editor.fill('# My Awesome Project\n\nFast and private developer workspace.');
      await expect(preview.locator('h1')).toHaveText('My Awesome Project');
      await expect(preview.locator('p')).toContainText('Fast and private developer workspace.');
    });

    test('TC-RM-2: Quick Insert badge component appends snippet to editor', async ({ page }) => {
      const editor = page.locator('#rg-editor');
      const insertBtn = page.locator('.rg-insert-btn').first();

      await editor.fill('');
      await insertBtn.click();

      const content = await editor.inputValue();
      expect(content).toContain('badge');
    });

    test('TC-RM-3: View mode toggling switches between Split, Edit Only, and Preview Only', async ({ page }) => {
      const editOnlyBtn = page.locator('#rg-view-edit');
      const previewOnlyBtn = page.locator('#rg-view-preview');
      const editorPane = page.locator('#rg-editor-pane');
      const previewPane = page.locator('#rg-preview-pane');

      await editOnlyBtn.click();
      await expect(previewPane).toBeHidden();
      await expect(editorPane).toBeVisible();

      await previewOnlyBtn.click();
      await expect(editorPane).toBeHidden();
      await expect(previewPane).toBeVisible();
    });
  });

  test.describe('4. Regex Tester & Live Highlighter (/dev/regex-tester)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/regex-tester');
      await page.waitForLoadState('networkidle');
    });

    test('TC-RX-1: Match regular expression pattern with capture groups and highlight matches', async ({ page }) => {
      const patternInput = page.locator('#regex-pattern-input');
      const testInput = page.locator('#regex-test-input');
      const statusText = page.locator('#regex-status-text');
      const highlightPreview = page.locator('#regex-highlight-preview');

      await patternInput.fill('([a-z]+)@([a-z]+\\.[a-z]+)');
      await testInput.fill('Contact support@bugsnip.com or sales@example.org for help.');

      await expect(statusText).toHaveText('2 Matches Found');
      await expect(highlightPreview.locator('mark')).toHaveCount(2);
    });

    test('TC-RX-2: Malformed regex pattern -> shows syntax error without crashing', async ({ page }) => {
      const patternInput = page.locator('#regex-pattern-input');
      const statusText = page.locator('#regex-status-text');
      const errorBox = page.locator('#regex-error-box');

      await patternInput.fill('[a-z+'); // Invalid unclosed character class
      await expect(statusText).toHaveText('Syntax Error');
      await expect(errorBox).toBeVisible();
    });

    test('TC-RX-3: Clear Text button resets test string and highlights', async ({ page }) => {
      const testInput = page.locator('#regex-test-input');
      const clearBtn = page.locator('#regex-clear-text-btn');
      const statusText = page.locator('#regex-status-text');

      await testInput.fill('Some text');
      await clearBtn.click();

      expect(await testInput.inputValue()).toBe('');
      await expect(statusText).toHaveText('0 Matches Found');
    });
  });
});
