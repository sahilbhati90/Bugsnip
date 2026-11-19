import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('Server Tool: SVG to PNG / PNG to SVG (/media/svg-png-converter)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/media/svg-png-converter');
    await page.waitForLoadState('networkidle');
  });

  test('TC-1: SVG to PNG - Upload valid SVG -> completes rasterization, shows PNG preview and download', async ({ page }) => {
    const validSvgPath = path.join(FIXTURES_DIR, 'valid.svg');
    const fileInput = page.locator('#img-drop-zone input[type="file"]');
    await fileInput.setInputFiles(validSvgPath);

    const convertBtn = page.locator('#convert-btn');
    await expect(convertBtn).toBeEnabled();
    await convertBtn.click();

    const resultsContainer = page.locator('#results-container');
    await expect(resultsContainer).toBeVisible({ timeout: 20000 });

    const downloadBtn = page.locator('#download-btn');
    await expect(downloadBtn).toBeVisible();
    await expect(page.locator('#result-png-preview')).toBeVisible();
  });

  test('TC-2: PNG to SVG - Switch tab, upload valid PNG -> traces vector SVG, shows copy & download buttons', async ({ page }) => {
    const tabPngToSvg = page.locator('#tab-png-to-svg');
    await tabPngToSvg.click();

    const validPngPath = path.join(FIXTURES_DIR, 'valid.png');
    const fileInput = page.locator('#img-drop-zone input[type="file"]');
    await fileInput.setInputFiles(validPngPath);

    const convertBtn = page.locator('#convert-btn');
    await expect(convertBtn).toBeEnabled();
    await convertBtn.click();

    const resultsContainer = page.locator('#results-container');
    await expect(resultsContainer).toBeVisible({ timeout: 20000 });

    const downloadBtn = page.locator('#download-btn');
    await expect(downloadBtn).toBeVisible();
    await expect(page.locator('#result-svg-preview')).toBeVisible();
  });

  test('TC-3: Upload corrupted SVG in SVG to PNG mode -> shows clear error message banner', async ({ page }) => {
    const corruptedSvgPath = path.join(FIXTURES_DIR, 'corrupted.svg');
    const fileInput = page.locator('#img-drop-zone input[type="file"]');
    await fileInput.setInputFiles(corruptedSvgPath);

    const convertBtn = page.locator('#convert-btn');
    if (await convertBtn.isEnabled()) {
      await convertBtn.click();
    }

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 15000 });
    const errorMessage = page.locator('#error-message');
    await expect(errorMessage).not.toBeEmpty();
  });

  test('TC-4: Upload empty (0-byte) file -> shows error message', async ({ page }) => {
    const emptySvgPath = path.join(FIXTURES_DIR, 'empty.svg');
    const fileInput = page.locator('#img-drop-zone input[type="file"]');
    await fileInput.setInputFiles(emptySvgPath);

    const convertBtn = page.locator('#convert-btn');
    if (await convertBtn.isEnabled()) {
      await convertBtn.click();
    }

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#error-message')).not.toBeEmpty();
  });

  test('TC-5: Upload wrong file type (.txt) -> shows validation error', async ({ page }) => {
    const wrongFilePath = path.join(FIXTURES_DIR, 'wrong-file.txt');
    const fileInput = page.locator('#img-drop-zone input[type="file"]');
    await fileInput.setInputFiles(wrongFilePath);

    const errorBanner = page.locator('#error-banner');
    await expect(errorBanner).toBeVisible();
    await expect(page.locator('#error-message')).toContainText(/not an SVG/i);
  });

  test('TC-6: Concurrency - 3 simultaneous SVG to PNG requests complete successfully without collision', async ({ request }) => {
    const validSvgPath = path.join(FIXTURES_DIR, 'valid.svg');
    const fileBuffer = fs.readFileSync(validSvgPath);

    const makeRequest = async (index: number) => {
      const response = await request.post('/api/image/svg-to-png', {
        headers: {
          'Origin': 'http://localhost:4321',
          'Referer': 'http://localhost:4321/media/svg-png-converter',
        },
        multipart: {
          file: {
            name: `concurrent-svg-${index}.svg`,
            mimeType: 'image/svg+xml',
            buffer: fileBuffer,
          },
          width: 256,
        },
      });
      expect(response.status()).toBe(200);
      const resBody = await response.body();
      expect(resBody.length).toBeGreaterThan(0);
      return { index, status: response.status(), length: resBody.length };
    };

    const results = await Promise.all([
      makeRequest(1),
      makeRequest(2),
      makeRequest(3),
    ]);

    expect(results).toHaveLength(3);
    results.forEach((res) => {
      expect(res.status).toBe(200);
      expect(res.length).toBeGreaterThan(0);
    });
  });

  test('TC-7: 301 Redirects - Old /dev and /tools URLs redirect to /media/svg-png-converter', async ({ page, request }) => {
    const legacyRoutes = [
      '/dev/svg-png-converter',
      '/dev/svg-to-png-png-to-svg',
      '/tools/svg-png-converter',
      '/media/svg-to-png-png-to-svg'
    ];

    for (const route of legacyRoutes) {
      // Test HTTP status code redirect with maxRedirects: 0
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status()).toBe(301);
      const location = res.headers()['location'];
      expect(location).toBe('/media/svg-png-converter');

      // Test browser navigation follows redirect cleanly
      await page.goto(route);
      await expect(page).toHaveURL(/.*\/media\/svg-png-converter/);
      await expect(page.locator('h1')).toBeVisible();
    }
  });

  test('TC-8: SEO & Navigation - Canonical tag, breadcrumbs, JSON-LD, and nav menus', async ({ page, request }) => {
    // 1. Canonical tag
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/media/svg-png-converter');

    // 2. Visible Breadcrumb navigation
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/media"]')).toBeVisible();

    // 3. Structured Data JSON-LD
    const jsonLdScripts = await page.locator('script[type="application/ld+json"]').all();
    expect(jsonLdScripts.length).toBeGreaterThanOrEqual(1);
    let parsedGraph: any[] = [];
    for (const script of jsonLdScripts) {
      const content = await script.textContent();
      if (content) {
        const parsed = JSON.parse(content);
        if (parsed['@graph']) {
          parsedGraph.push(...parsed['@graph']);
        } else {
          parsedGraph.push(parsed);
        }
      }
    }
    const breadcrumb = parsedGraph.find((item) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement[1].name).toBe('Media Utilities');
    expect(breadcrumb.itemListElement[1].item).toBe('https://bugsnip.com/media');

    // 4. Navbar verification
    // Media tools dropdown has SVG to PNG converter
    const mediaDropdownLink = page.locator('header a[href="/media/svg-png-converter"]');
    await expect(mediaDropdownLink).toBeAttached();

    // Dev Suite dropdown does NOT have SVG converter
    const devSuiteLinks = await page.locator('header .group:has(a[href="/dev"]) a').evaluateAll(
      (els) => els.map((el) => el.getAttribute('href'))
    );
    const hasSvgInDev = devSuiteLinks.some((href) => href?.includes('svg'));
    expect(hasSvgInDev).toBe(false);

    // 5. Sitemap.xml lists /media/svg-png-converter
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('https://bugsnip.com/media/svg-png-converter');
    expect(sitemapXml).not.toContain('https://bugsnip.com/dev/svg');
    expect(sitemapXml).not.toContain('https://bugsnip.com/tools/svg');
  });
});
