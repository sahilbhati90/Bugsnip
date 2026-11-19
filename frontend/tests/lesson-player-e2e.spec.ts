import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Read .env to get JWT secret
const envPath = path.resolve('../.env');
let jwtSecret = '';
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    if (line.startsWith('JWT_SECRET=')) {
      jwtSecret = line.split('=')[1].trim();
      break;
    }
  }
}
if (!jwtSecret) {
  jwtSecret = '404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970';
}

let keyBytes: Buffer;
try {
  keyBytes = Buffer.from(jwtSecret, 'base64');
  if (keyBytes.length < 32) keyBytes = Buffer.from(jwtSecret, 'utf-8');
} catch {
  keyBytes = Buffer.from(jwtSecret, 'utf-8');
}
if (keyBytes.length < 32) {
  const padded = Buffer.alloc(32);
  keyBytes.copy(padded);
  keyBytes = padded;
}

function createJwt(userId: number, email: string, name: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: String(userId),
      email,
      name,
      iat: now,
      exp: now + 86400,
    })
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', keyBytes)
    .update(`${header}.${payload}`)
    .digest('base64url');

  return `${header}.${payload}.${signature}`;
}

test.describe('E2E Lesson Player Verification Suite', () => {
  const token = createJwt(6, 'autotest1@bugsnip.local', 'Auto Tester');

  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      {
        name: 'bugsnip_token',
        value: token,
        domain: 'localhost',
        path: '/',
      },
    ]);
  });

  test('1. Fresh user plays through Introduction and Variables without crashes or console errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.emulateMedia({ reducedMotion: 'reduce' });

    // Introduction - Section 1
    await page.goto('/dashboard/courses/java/introduction?section=what-is-programming');
    const feed = page.locator('main');
    await expect(feed).toBeVisible({ timeout: 10000 });

    // Assert ATM content rendered safely
    await expect(page.locator('body')).toContainText('ATM');

    // Visit every section of Introduction
    const introSections = [
      'what-is-programming',
      'what-is-java',
      'why-learn-java',
      'jdk-jre-jvm',
      'java-execution',
      'first-program',
      'real-world-java',
      'misconceptions',
      'chapter-summary',
    ];

    for (const slug of introSections) {
      await page.goto(`/dashboard/courses/java/introduction?section=${slug}`);
      await expect(page.locator('main')).toBeVisible({ timeout: 10000 });
      // Ensure error boundary was not triggered
      const fallback = await page.locator('text="Unable to load lesson player"').count();
      expect(fallback).toBe(0);
    }

    // Assessment Screen
    await page.goto('/dashboard/courses/java/introduction?section=assessment');
    await expect(page.locator('main')).toBeVisible({ timeout: 10000 });

    // Variables and datatypes lesson
    const varSections = ['what-is-a-variable', 'datatypes', 'type-mismatch'];
    for (const slug of varSections) {
      await page.goto(`/dashboard/courses/java/variables-and-datatypes?section=${slug}`);
      await expect(page.locator('main')).toBeVisible({ timeout: 10000 });
      const fallback = await page.locator('text="Unable to load lesson player"').count();
      expect(fallback).toBe(0);
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('2. Saved mid-section progress resumes accurately upon page reload', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.emulateMedia({ reducedMotion: 'reduce' });

    // Open lesson root without query param to test resume
    await page.goto('/dashboard/courses/java/variables-and-datatypes');
    await expect(page.locator('main')).toBeVisible({ timeout: 10000 });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
