import { test, expect } from '@playwright/test';

/**
 * Visual Regression Suite
 * -----------------------
 * Covers all 28 canonical tool pages across /dev/, /student/, and /media/.
 *
 * First run: npx playwright test tests/visual.spec.ts --update-snapshots
 *   -> generates baseline screenshots in tests/visual.spec.ts-snapshots/
 *
 * Subsequent runs: npx playwright test tests/visual.spec.ts
 *   -> pixel-diffs against baselines, fails if drift > maxDiffPixelRatio
 *
 * Dynamic regions are masked so random UUIDs / canvas gradients don't
 * cause false positives.
 */

const TOOLS = [
  // Dev Suite
  { url: '/dev/json-formatter',              name: 'json-formatter' },
  { url: '/dev/json-minifier',               name: 'json-minifier' },
  { url: '/dev/json-to-csv',                 name: 'json-to-csv' },
  { url: '/dev/base64-encoder-decoder',      name: 'base64-encoder-decoder' },
  { url: '/dev/jwt-decoder-encoder',         name: 'jwt-decoder-encoder' },
  { url: '/dev/hash-generator',              name: 'hash-generator' },
  { url: '/dev/uuid-generator',              name: 'uuid-generator' },
  { url: '/dev/diff-checker',                name: 'diff-checker' },
  { url: '/dev/html-to-markdown',            name: 'html-to-markdown' },
  { url: '/dev/readme-generator',            name: 'readme-generator' },
  { url: '/dev/regex-tester',                name: 'regex-tester' },
  { url: '/dev/lorem-ipsum-generator',       name: 'lorem-ipsum-generator' },
  { url: '/dev/color-converter',             name: 'color-converter' },
  { url: '/dev/pdf-to-markdown',             name: 'pdf-to-markdown' },

  // Student Suite
  { url: '/student/word-counter',            name: 'word-counter' },
  { url: '/student/text-case-converter',     name: 'text-case-converter' },
  { url: '/student/clean-text',              name: 'clean-text' },
  { url: '/student/citation-builder',        name: 'citation-builder' },
  { url: '/student/compress-pdf',            name: 'compress-pdf' },
  { url: '/student/merge-split-pdf',         name: 'merge-split-pdf' },
  { url: '/student/pdf-word-converter',      name: 'pdf-word-converter' },

  // Media Suite
  { url: '/media/audio-trimmer',                   name: 'audio-trimmer' },
  { url: '/media/video-to-gif',                    name: 'video-to-gif' },
  { url: '/media/svg-png-converter',               name: 'svg-png-converter' },
  { url: '/media/color-picker-gradient-generator', name: 'color-picker-gradient-generator' },
  { url: '/media/image-compressor',                name: 'image-compressor' },
  { url: '/media/image-format-converter',          name: 'image-format-converter' },
  { url: '/media/crop-resize-image',               name: 'crop-resize-image' },
];

/**
 * Per-tool mask selectors for dynamic / non-deterministic regions.
 * Anything listed here will be painted over with a solid box before
 * the screenshot is taken, preventing spurious diff failures.
 */
const DYNAMIC_MASKS: Record<string, string[]> = {
  'uuid-generator': ['#uuid-items-container'],
  'color-picker-gradient-generator': ['#gradient-preview-canvas', '#main-hex-display'],
  'color-converter': ['#cc-hex-display'],
  'hash-generator': ['#hash-md5-val', '#hash-sha256-val', '#hash-sha1-val', '#hash-sha512-val'],
  'lorem-ipsum-generator': ['#output-textarea'],
  'readme-generator': ['#rg-preview'],
};

test.describe('Visual Regression: All Tool Pages', () => {
  for (const tool of TOOLS) {
    test(`Visual: ${tool.name} (${tool.url})`, async ({ page }) => {
      await page.goto(tool.url);
      await page.waitForLoadState('networkidle');

      // Freeze animations before screenshot
      await page.evaluate(() => {
        document
          .querySelectorAll('[data-loading], .animate-spin, .animate-pulse')
          .forEach((el) => (el as HTMLElement).style.setProperty('animation', 'none', 'important'));
      });

      // Build mask array for this tool
      const maskSelectors = DYNAMIC_MASKS[tool.name] ?? [];
      const masks = maskSelectors.map((sel) => page.locator(sel));

      await expect(page).toHaveScreenshot(`${tool.name}.png`, {
        fullPage: true,
        maxDiffPixelRatio: 0.05,
        mask: masks,
        animations: 'disabled',
      });
    });
  }
});

test.describe('Visual: Navbar consistency across sections', () => {
  const sectionRoots = [
    { route: '/',        label: 'home' },
    { route: '/dev',     label: 'dev' },
    { route: '/student', label: 'student' },
    { route: '/media',   label: 'media' },
  ];

  for (const { route, label } of sectionRoots) {
    test(`Navbar consistent on ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState('networkidle');

      const navbar = page.locator('header').first();
      await expect(navbar).toHaveScreenshot(`navbar-${label}.png`, {
        maxDiffPixelRatio: 0.02,
        animations: 'disabled',
      });
    });
  }
});
