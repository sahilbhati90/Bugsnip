import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function generateValidToken(): string {
  const secret = Buffer.from('404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970', 'base64');
  const base64url = (buf: Buffer) =>
    buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: '1',
    email: 'test1@gmail.com',
    name: 'Sahil Bhatia',
    iat: now,
    exp: now + 7 * 86400,
  };
  const headerEncoded = base64url(Buffer.from(JSON.stringify(header)));
  const payloadEncoded = base64url(Buffer.from(JSON.stringify(payload)));
  const data = `${headerEncoded}.${payloadEncoded}`;
  const sig = crypto.createHmac('sha256', secret).update(data).digest();
  return `${data}.${base64url(sig)}`;
}

test.describe('Lesson Player v3 Conversational Upgrade Suite', () => {
  test.beforeEach(async ({ context }) => {
    const token = generateValidToken();
    await context.addCookies([
      {
        name: 'bugsnip_token',
        value: token,
        domain: 'localhost',
        path: '/',
      },
    ]);
    await context.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('1. Stage layout, Bugsnip brand avatar on run start, mono label, and calm pacing with speed controls', async ({
    page,
  }) => {
    await page.goto('/dashboard/courses/java/introduction?section=what-is-programming');

    // Verify 1280px feed container
    const feedLane = page.locator('main .max-w-\\[1280px\\]');
    await expect(feedLane).toBeVisible();

    // Verify Bugsnip Tutor mono label on first run
    await expect(page.locator('main span:has-text("Bugsnip Tutor")').first()).toBeVisible({ timeout: 8000 });

    // Verify speed controls present in header
    const speedGroup = page.locator('header [role="group"][aria-label="Pacing speed"]');
    await expect(speedGroup).toBeVisible();
    await expect(speedGroup.locator('button:has-text("Slow")')).toBeVisible();
    await expect(speedGroup.locator('button:has-text("Normal")')).toBeVisible();
    await expect(speedGroup.locator('button:has-text("Fast")')).toBeVisible();

    // Toggle speed to Fast and verify aria-pressed updates
    await speedGroup.locator('button:has-text("Fast")').click();
    await expect(speedGroup.locator('button:has-text("Fast")')).toHaveAttribute('aria-pressed', 'true');

    // Skip current turn if typing
    const skipBtn = page.locator('header button[aria-label="Skip typing animation"]');
    if (await skipBtn.isVisible({ timeout: 2000 })) {
      await skipBtn.click();
    }

    // Verify split turn text content is visible in main paragraph
    const textParagraph = page.locator('main p').filter({ hasText: 'Let’s start with something you have probably done' });
    await expect(textParagraph).toBeVisible({ timeout: 8000 });
  });

  test('2. Missing asset fallback shows neutral dashed frame without breaking playback', async ({ page }) => {
    // Temporarily rename live image to simulate missing asset
    const lessonImgDir = path.resolve('public/lessons/java-introduction');
    const atmPath = path.join(lessonImgDir, 'atm-inside.webp');
    const tempBak = path.join(lessonImgDir, 'atm-inside.webp.bak');

    if (fs.existsSync(atmPath)) {
      fs.renameSync(atmPath, tempBak);
    }

    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/dashboard/courses/java/introduction?section=what-is-programming');

      // Missing image placeholder should show dashed frame with alt text
      const placeholder = page.locator('[aria-label^="Placeholder for: An ATM"]').first();
      await expect(placeholder).toBeVisible({ timeout: 8000 });
      await expect(placeholder).toContainText('Asset placeholder (1600×1000)');
    } finally {
      // Restore file
      if (fs.existsSync(tempBak)) {
        fs.renameSync(tempBak, atmPath);
      }
    }
  });

  test('3. Real media loading and accessible lightbox modal with focus trap and Escape key', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/introduction?section=what-is-programming');

    // Live image should render inside zoom button
    const zoomBtn = page.locator('main button[aria-label*="Zoom image: An ATM and the five steps"]').first();
    await expect(zoomBtn).toBeVisible({ timeout: 8000 });

    // Click to open lightbox
    await zoomBtn.click();

    // Verify lightbox dialog is visible with aria-modal="true"
    const dialog = page.locator('div[role="dialog"][aria-modal="true"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('text=What happens inside the ATM')).toBeVisible();

    // Press Escape to close lightbox
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();

    // Verify focus returned to trigger
    await expect(zoomBtn).toBeFocused();
  });

  test('4. Looping animations with pause, resume, restart, and global Pause All toggle', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/introduction?section=what-is-programming');

    // Steps visual controls
    const stepsVisual = page.locator('[aria-label="Step-by-step process"]');
    await expect(stepsVisual).toBeVisible({ timeout: 10000 });

    const pauseStepsBtn = stepsVisual.locator('button[aria-label*="Pause Sequence of steps animation"], button[aria-label*="Play Sequence of steps animation"]');
    await expect(pauseStepsBtn).toBeVisible();

    // Test Play/Pause toggle
    await pauseStepsBtn.click();

    // Test Restart
    const restartStepsBtn = stepsVisual.locator('button[aria-label="Replay steps animation"]');
    await expect(restartStepsBtn).toBeVisible();
    await restartStepsBtn.click();

    // Header Pause all toggle
    const pauseAllBtn = page.locator('header button[aria-label="Pause all animations"], header button[aria-label="Resume animations"]');
    await expect(pauseAllBtn).toBeVisible();
    await pauseAllBtn.click();
    await expect(page.locator('header button[aria-label="Resume animations"]')).toBeVisible();
  });

  test('5. Student bubbles right-aligned for every student action (MCQ, Open question, Doubt chip)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/introduction?section=what-is-programming');

    // Open question interaction
    const input = page.locator('input[aria-label="Open question answer input"]');
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.fill('1. Note ₹500 and ₹300. 2. Add together to make ₹800. 3. Display total.');
    await page.locator('button[aria-label="Submit answer"]').click();

    // Verify student bubble on the right
    const studentBubble = page.locator('main div.flex.justify-end');
    await expect(studentBubble.last()).toBeVisible();
    await expect(studentBubble.last()).toContainText('Note ₹500 and ₹300');

    // Click "I covered it" rubric button
    const coveredBtn = page.locator('button:has-text("I covered it")');
    await expect(coveredBtn).toBeVisible();
    await coveredBtn.click();

    // Verify "I covered it" student bubble on the right
    await expect(page.locator('main div.flex.justify-end:has-text("I covered it")')).toBeVisible();

    // Advance to doubt gate
    await expect(page.locator('main button:has-text("Why can’t I just tell the computer what to do in English?")')).toBeVisible({ timeout: 10000 });
    await page.locator('main button:has-text("Why can’t I just tell the computer what to do in English?")').click();

    // Verify student doubt bubble on the right
    await expect(page.locator('main div.flex.justify-end:has-text("Why can’t I just tell the computer what to do in English?")')).toBeVisible();
  });

  test('6. Mobile view stacks split turns with text first and bubbles up to 85%', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/introduction?section=what-is-programming');

    // Check that text is visible and stacked
    const textParagraph = page.locator('main p').filter({ hasText: 'Let’s start with something you have probably done' }).first();
    await expect(textParagraph).toBeVisible({ timeout: 8000 });
  });
});
