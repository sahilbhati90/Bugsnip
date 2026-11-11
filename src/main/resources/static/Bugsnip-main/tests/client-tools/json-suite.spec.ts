import { test, expect } from '@playwright/test';

test.describe('Client Tools: JSON Suite', () => {
  test.describe('1. JSON Formatter, Validator & Tree Viewer (/dev/json-formatter)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/json-formatter');
      await page.waitForLoadState('networkidle');
    });

    test('TC-JF1: Valid JSON input -> validates, formats, and generates TypeScript types', async ({ page }) => {
      const srcInput = page.locator('#json-src-input');
      const outEditor = page.locator('#json-out-editor');
      const statusText = page.locator('#json-status-text');

      const sampleJson = '{"app":"Bugsnip","stars":100,"active":true,"tags":["tool","dev"]}';
      await srcInput.fill(sampleJson);

      await expect(statusText).toContainText('Valid JSON');
      const formattedValue = await outEditor.inputValue();
      expect(formattedValue).toContain('"app": "Bugsnip"');
      expect(formattedValue).toContain('"stars": 100');

      // Test TypeScript tab
      const typeTabBtn = page.locator('button[data-right-tab="type"]');
      if (await typeTabBtn.isVisible()) {
        await typeTabBtn.click();
        const typeEditor = page.locator('#type-out-editor');
        await expect(typeEditor).toBeVisible();
        await expect(typeEditor).toHaveValue(/export interface Response/);
        await expect(typeEditor).toHaveValue(/app: string;/);
      }

      // Test Tree view tab
      const treeTabBtn = page.locator('button[data-right-tab="tree"]');
      if (await treeTabBtn.isVisible()) {
        await treeTabBtn.click();
        const treeContainer = page.locator('#right-tree-container');
        await expect(treeContainer).toBeVisible();
        await expect(treeContainer).toContainText('Bugsnip');
      }
    });

    test('TC-JF2: Malformed JSON -> displays syntax error and error message in output', async ({ page }) => {
      const srcInput = page.locator('#json-src-input');
      const outEditor = page.locator('#json-out-editor');
      const statusText = page.locator('#json-status-text');

      await srcInput.fill('{"invalid": json payload, trailing: }');
      await expect(statusText).toContainText('Syntax Error');
      const outValue = await outEditor.inputValue();
      expect(outValue).toContain('Error parsing JSON payload');
    });

    test('TC-JF3: Empty input handling -> resets status and clears editor outputs', async ({ page }) => {
      const srcInput = page.locator('#json-src-input');
      const outEditor = page.locator('#json-out-editor');
      const statusText = page.locator('#json-status-text');

      await srcInput.fill('');
      await expect(statusText).toHaveText('Ready');
      await expect(outEditor).toHaveValue('');
    });
  });

  test.describe('2. JSON Minifier (/dev/json-minifier)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/json-minifier');
      await page.waitForLoadState('networkidle');
    });

    test('TC-JM1: Multiline formatted JSON -> compresses whitespace and strips linebreaks', async ({ page }) => {
      const srcInput = page.locator('#json-src-input');
      const outEditor = page.locator('#json-out-editor');
      const statusText = page.locator('#json-status-text');

      const multiline = '{\n  "service": "api",\n  "version": 2,\n  "ok": true\n}';
      await srcInput.fill(multiline);

      await expect(statusText).toContainText('Valid JSON');
      const minifiedValue = await outEditor.inputValue();
      expect(minifiedValue).toBe('{"service":"api","version":2,"ok":true}');
    });

    test('TC-JM2: Malformed JSON -> catches syntax error and displays error banner', async ({ page }) => {
      const srcInput = page.locator('#json-src-input');
      const statusText = page.locator('#json-status-text');

      await srcInput.fill('{"missing": "closing bracket"');
      await expect(statusText).toContainText('Syntax Error');
    });

    test('TC-JM3: Empty input -> gracefully clears output without errors', async ({ page }) => {
      const srcInput = page.locator('#json-src-input');
      const outEditor = page.locator('#json-out-editor');
      await srcInput.fill('');
      await expect(outEditor).toHaveValue('');
    });
  });

  test.describe('3. JSON to CSV / CSV to JSON Converter (/dev/json-to-csv)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/json-to-csv');
      await page.waitForLoadState('networkidle');
    });

    test('TC-JC1: JSON to CSV conversion -> generates valid CSV and preview table', async ({ page }) => {
      const inputText = page.locator('#input-text');
      const outputText = page.locator('#output-text');
      const outputStats = page.locator('#output-stats');
      const tableContainer = page.locator('#table-container');

      const jsonPayload = JSON.stringify([
        { id: 1, name: 'Alice', role: 'Engineer' },
        { id: 2, name: 'Bob', role: 'Designer' }
      ]);
      await inputText.fill(jsonPayload);

      await expect(outputStats).toContainText('2 rows • 3 columns');
      const csvOut = await outputText.inputValue();
      expect(csvOut).toContain('id,name,role');
      expect(csvOut).toContain('1,Alice,Engineer');
      expect(csvOut).toContain('2,Bob,Designer');
      await expect(tableContainer).toContainText('Alice');
      await expect(tableContainer).toContainText('Bob');
    });

    test('TC-JC2: CSV to JSON conversion mode -> transforms CSV rows into JSON objects', async ({ page }) => {
      const csvModeBtn = page.locator('#mode-csv-to-json');
      await csvModeBtn.click();

      const inputText = page.locator('#input-text');
      const outputText = page.locator('#output-text');
      const outputStats = page.locator('#output-stats');

      const csvData = 'id,title,published\n101,Post One,true\n102,Post Two,false';
      await inputText.fill(csvData);

      await expect(outputStats).toContainText('2 rows • 3 columns');
      const jsonOut = await outputText.inputValue();
      const parsed = JSON.parse(jsonOut);
      expect(parsed).toHaveLength(2);
      expect(parsed[0].id).toBe(101);
      expect(parsed[0].title).toBe('Post One');
      expect(parsed[0].published).toBe(true);
    });

    test('TC-JC3: Malformed JSON input -> shows error banner without crashing', async ({ page }) => {
      const inputText = page.locator('#input-text');
      const errorBanner = page.locator('#error-banner');
      const errorMessage = page.locator('#error-message');

      await inputText.fill('invalid json payload [123');
      await expect(errorBanner).toBeVisible();
      await expect(errorMessage).not.toBeEmpty();
    });

    test('TC-JC4: Empty input -> clears output and statistics', async ({ page }) => {
      const inputText = page.locator('#input-text');
      const outputText = page.locator('#output-text');
      const outputStats = page.locator('#output-stats');
      const errorBanner = page.locator('#error-banner');

      await inputText.fill('');
      await expect(outputText).toHaveValue('');
      await expect(outputStats).toContainText('0 rows • 0 columns');
      await expect(errorBanner).toBeHidden();
    });
  });

  test.describe('4. CSV to Excel Converter (/dev/csv-to-excel)', () => {
    test.beforeEach(async ({ page }) => {
      page.on('console', msg => console.log('PAGE LOG:', msg.text()));
      page.on('pageerror', err => console.log('PAGE ERROR:', err));
      await page.goto('/dev/csv-to-excel');
      await page.waitForLoadState('networkidle');
    });

    test('TC-CE1: Valid CSV input -> parses, updates statistics, and renders table preview', async ({ page }) => {
      const csvInput = page.locator('#csv-input-area');
      const statsEl = page.locator('#stats-csv2excel');
      const previewTable = page.locator('#preview-table-csv2excel');
      const btnDownload = page.locator('#btn-download-xlsx');

      const sampleCsv = `id,name,email,role,department,salary
1,Alice Smith,alice@example.com,Senior Developer,Engineering,125000
2,Bob Jones,"jones, bob@example.com",Data Analyst,Analytics,95000
3,Charlie Brown,charlie@example.com,"Manager, QA",Quality,110000
4,Diana Prince,diana@example.com,Product Manager,Product,135000
5,Evan Wright,evan@example.com,"DevOps Lead, Cloud",Infrastructure,130000`;

      await csvInput.fill(sampleCsv);

      await expect(statsEl).toContainText('5 data rows • 6 cols');
      await expect(previewTable).toBeVisible();
      await expect(previewTable).toContainText('Alice Smith');
      await expect(previewTable).toContainText('DevOps Lead, Cloud');
      await expect(btnDownload).toBeEnabled();
    });

    test('TC-CE2: Ragged CSV input -> displays warning alert while keeping download enabled', async ({ page }) => {
      const csvInput = page.locator('#csv-input-area');
      const alertWarn = page.locator('#alert-warn-csv2excel');
      const btnDownload = page.locator('#btn-download-xlsx');

      const raggedCsv = `col1,col2,col3\nval1\nval1,val2,val3,val4`;
      await csvInput.fill(raggedCsv);

      await expect(alertWarn).toBeVisible();
      await expect(alertWarn).toContainText('Inconsistent column count');
      await expect(btnDownload).toBeEnabled();
    });

    test('TC-CE3: Header toggle & Delimiter override -> correctly re-parses grid', async ({ page }) => {
      const csvInput = page.locator('#csv-input-area');
      const delimiterSelect = page.locator('#delimiter-select');
      const optHasHeader = page.locator('#opt-has-header');
      const previewThead = page.locator('#preview-thead-csv2excel');

      await delimiterSelect.selectOption(';');
      await optHasHeader.uncheck();

      await csvInput.fill('A1;B1;C1\nA2;B2;C2');

      await expect(previewThead).toContainText('Column 1');
      await expect(previewThead).toContainText('Column 2');
      await expect(previewThead).toContainText('Column 3');
    });

    test('TC-CE4: Empty input -> resets stats and disables download button', async ({ page }) => {
      const csvInput = page.locator('#csv-input-area');
      const statsEl = page.locator('#stats-csv2excel');
      const btnDownload = page.locator('#btn-download-xlsx');

      await csvInput.fill('');
      await expect(statsEl).toContainText('0 rows • 0 cols');
      await expect(btnDownload).toBeDisabled();
    });
  });

  test.describe('5. Excel to CSV Converter (/dev/excel-to-csv)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/excel-to-csv');
      await page.waitForLoadState('networkidle');
    });

    test('TC-EC1: Click Sample -> loads multi-sheet workbook, previews Q1 Sales Report, updates on sheet switch & delimiter change', async ({ page }) => {
      const btnSample = page.locator('#btn-sample-excel2csv');
      const previewContainer = page.locator('#preview-container-excel2csv');
      const sheetSelectWrapper = page.locator('#sheet-select-wrapper-excel2csv');
      const sheetSelect = page.locator('#sheet-select-excel2csv');
      const delimiterSelect = page.locator('#delimiter-select-excel2csv');
      const csvOutputArea = page.locator('#csv-output-area-excel2csv');
      const previewTable = page.locator('#preview-table-excel2csv');
      const btnCopy = page.locator('#btn-copy-csv-excel2csv');
      const btnDownload = page.locator('#btn-download-csv-excel2csv');

      await btnSample.click();

      await expect(previewContainer).toBeVisible();
      await expect(sheetSelectWrapper).toBeVisible();
      await expect(sheetSelect).toHaveValue('Q1 Sales Report');
      await expect(csvOutputArea).toHaveValue(/North America,January,Alice Smith/);
      await expect(previewTable).toContainText('North America');
      await expect(previewTable).toContainText('Alice Smith');
      await expect(btnCopy).toBeVisible();
      await expect(btnDownload).toBeVisible();

      // Test switching to Q2 Sales Report
      await sheetSelect.selectOption('Q2 Sales Report');
      await expect(csvOutputArea).toHaveValue(/North America,April,Alice Smith/);
      await expect(previewTable).toContainText('April');

      // Test changing delimiter to semicolon
      await delimiterSelect.selectOption(';');
      await expect(csvOutputArea).toHaveValue(/North America;April;Alice Smith/);
    });

    test('TC-EC2: Clear button -> resets UI state and hides preview container', async ({ page }) => {
      const btnSample = page.locator('#btn-sample-excel2csv');
      const btnClear = page.locator('#btn-clear-excel2csv');
      const previewContainer = page.locator('#preview-container-excel2csv');
      const dropzone = page.locator('#dropzone-excel2csv');

      await btnSample.click();
      await expect(previewContainer).toBeVisible();

      await btnClear.click();
      await expect(previewContainer).toBeHidden();
      await expect(dropzone).toBeVisible();
    });
  });
});


