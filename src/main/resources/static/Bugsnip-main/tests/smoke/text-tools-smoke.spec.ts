import { test, expect } from '@playwright/test';

test.describe('Smoke Tests: Text & Developer Tools', () => {
  test('Smoke 1: Base64 Encoder / Decoder (/dev/base64-encoder-decoder)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dev/base64-encoder-decoder');
    await page.waitForLoadState('networkidle');

    // Verify page rendered without uncaught JS exceptions
    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 2: JWT Token Decoder (/dev/jwt-decoder-encoder)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dev/jwt-decoder-encoder');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 3: Text Case Converter (/student/text-case-converter)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/student/text-case-converter');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 4: JSON Formatter & Validator (/dev/json-formatter)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dev/json-formatter');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 5: Text & Code Diff Checker (/dev/diff-checker)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dev/diff-checker');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 6: Hash Generator (/dev/hash-generator)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dev/hash-generator');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 7: UUID Generator (/dev/uuid-generator)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dev/uuid-generator');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 8: Word, Line & Character Counter (/student/word-counter)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/student/word-counter');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 9: Clean Text Sanitizer (/student/clean-text)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/student/clean-text');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 10: Citation Builder (/student/citation-builder)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/student/citation-builder');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 11: Lorem Ipsum & Dummy Data Generator (/dev/lorem-ipsum-generator)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/dev/lorem-ipsum-generator');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Smoke 12: Lorem Ipsum Generator - Student alias (/student/lorem-ipsum-generator)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/student/lorem-ipsum-generator');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h1, h2').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
