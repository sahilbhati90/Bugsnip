import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');

test.describe('SEO & Metadata Audit: SVG to PNG / PNG to SVG Converter (/media/svg-png-converter)', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/media/svg-png-converter');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Title tag contains primary keyword near start, is under ~60 characters, and ends with Bugsnip', async ({ page }) => {
    const title = await page.title();
    
    // Primary keyword near start
    expect(title.toLowerCase()).toMatch(/^svg to png/);
    
    // Length under ~60 characters
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.length).toBeGreaterThanOrEqual(30);
    
    // Brand name at end
    expect(title).toMatch(/(—|-)\s*Bugsnip$/i);
  });

  test('SEO-2: Meta description is between 140-165 characters, includes primary keywords naturally, and states core benefits', async ({ page }) => {
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).not.toBeNull();
    expect(description!.length).toBeGreaterThanOrEqual(140);
    expect(description!.length).toBeLessThanOrEqual(165);

    // Natural keywords & benefits
    const lower = description!.toLowerCase();
    expect(lower).toContain('svg to png');
    expect(lower).toContain('png to svg');
    expect(lower).toContain('convert');
    expect(lower).toContain('free');
  });

  test('SEO-3: Canonical URL tag points to clean primary page URL', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/media/svg-png-converter');
  });

  test('SEO-4: OpenGraph and Twitter Card social meta tags are present and accurately populated', async ({ page }) => {
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');

    expect(ogTitle).toContain('SVG to PNG');
    expect(ogDesc).toContain('Convert');
    expect(ogType).toBe('website');
    expect(ogUrl).toBe('https://bugsnip.com/media/svg-png-converter');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');

    expect(twitterCard).toBe('summary_large_image');
    expect(twitterTitle).toContain('SVG to PNG');
    expect(twitterDesc).toBeTruthy();

    const robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robots).toContain('index, follow');
    expect(robots).not.toContain('noindex');
  });

  test('SEO-5: JSON-LD Structured Data contains valid WebApplication, BreadcrumbList, and FAQPage schema', async ({ page }) => {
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

    // 1. WebApplication Schema
    const webApp = parsedGraph.find((item) => item['@type'] === 'WebApplication' || item['@type'] === 'SoftwareApplication');
    expect(webApp).toBeTruthy();
    expect(webApp.name).toContain('SVG to PNG');
    expect(webApp.applicationCategory).toBe('MultimediaApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers).toEqual(expect.objectContaining({ price: '0', priceCurrency: 'USD' }));
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(5);

    // 2. BreadcrumbList Schema
    const breadcrumb = parsedGraph.find((item) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement).toHaveLength(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[0].item).toBe('https://bugsnip.com');
    expect(breadcrumb.itemListElement[1].name).toBe('Media Utilities');
    expect(breadcrumb.itemListElement[1].item).toBe('https://bugsnip.com/media');
    expect(breadcrumb.itemListElement[2].name).toBe('SVG to PNG / PNG to SVG Converter');
    expect(breadcrumb.itemListElement[2].item).toBe('https://bugsnip.com/media/svg-png-converter');

    // 3. FAQPage Schema vs Visible FAQs (100% parity)
    const faqPage = parsedGraph.find((item) => item['@type'] === 'FAQPage');
    expect(faqPage).toBeTruthy();
    expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(5);

    const detailsElements = page.locator('details');
    const visibleDetailsCount = await detailsElements.count();
    expect(visibleDetailsCount).toBe(faqPage.mainEntity.length);

    for (let i = 0; i < visibleDetailsCount; i++) {
      const summaryText = await detailsElements.nth(i).locator('summary').textContent();
      const answerText = await detailsElements.nth(i).locator('div').textContent();
      const schemaItem = faqPage.mainEntity[i];

      expect(summaryText).toContain(schemaItem.name);
      expect(answerText?.trim()).toBe(schemaItem.acceptedAnswer.text.trim());
    }
  });

  test('SEO-6: Heading structure has exactly one h1 and logical h2/h3 hierarchy', async ({ page }) => {
    const h1Elements = page.locator('h1');
    const h1Count = await h1Elements.count();
    expect(h1Count).toBe(1);

    const h1Text = await h1Elements.first().textContent();
    expect(h1Text?.trim()).toBe('SVG to PNG / PNG to SVG Converter');

    const h2Elements = page.locator('h2');
    const h2Count = await h2Elements.count();
    expect(h2Count).toBeGreaterThanOrEqual(4);

    const h2Texts = await h2Elements.allTextContents();
    const joinedH2 = h2Texts.join(' ');
    expect(joinedH2).toContain('Why Choose Bugsnip SVG & PNG Converter');
    expect(joinedH2).toContain('How to Convert SVG to PNG and PNG to SVG');
    expect(joinedH2).toContain('SVG vs PNG');
    expect(joinedH2).toContain('Related Free Media Utilities');
    expect(joinedH2).toContain('Frequently Asked Questions');

    const h3Elements = page.locator('h3');
    const h3Count = await h3Elements.count();
    expect(h3Count).toBeGreaterThanOrEqual(8);
  });

  test('SEO-7: Visible breadcrumb and contextual internal links to related tools exist and are valid', async ({ page }) => {
    // Breadcrumb navigation
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/media"]')).toBeVisible();

    // Internal links to related tools
    const formatLink = page.locator('main a[href="/media/image-format-converter"]');
    await expect(formatLink.first()).toBeVisible();

    const compressorLink = page.locator('main a[href="/media/image-compressor"]');
    await expect(compressorLink.first()).toBeVisible();

    const cropResizeLink = page.locator('main a[href="/media/crop-resize-image"]');
    await expect(cropResizeLink.first()).toBeVisible();

    const colorPickerLink = page.locator('main a[href="/media/color-picker-gradient-generator"]');
    await expect(colorPickerLink.first()).toBeVisible();
  });

  test('SEO-8: Informational guide content and use cases are present on page beyond UI shell', async ({ page }) => {
    const howItWorks = page.locator('text=How to Convert SVG to PNG and PNG to SVG Online');
    await expect(howItWorks).toBeVisible();

    const svgVsPng = page.locator('text=SVG vs PNG: Understanding Vector and Raster Image Formats');
    await expect(svgVsPng).toBeVisible();

    const vectorTracing = page.locator('text=PNG to SVG Vector Tracing');
    await expect(vectorTracing.first()).toBeVisible();

    const rasterization = page.locator('text=SVG to PNG Rasterization');
    await expect(rasterization.first()).toBeVisible();
  });

  test('SEO-9: Image alt text and accessibility attributes are valid', async ({ page }) => {
    const validSvgPath = path.join(FIXTURES_DIR, 'valid.svg');
    const fileInput = page.locator('#img-drop-zone input[type="file"]');
    await fileInput.setInputFiles(validSvgPath);

    const convertBtn = page.locator('#convert-btn');
    await expect(convertBtn).toBeEnabled();
    await convertBtn.click();

    const resultsContainer = page.locator('#results-container');
    await expect(resultsContainer).toBeVisible({ timeout: 20000 });

    const previewImg = page.locator('#result-png-preview');
    const altText = await previewImg.getAttribute('alt');
    expect(altText).toBeTruthy();
    expect(altText).toContain('Converted PNG');
  });

  test('SEO-10: robots.txt and sitemap.xml endpoints are available and index svg-png-converter', async ({ request }) => {
    // Check robots.txt
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain('User-agent: *');
    expect(robotsTxt).toContain('Allow: /');
    expect(robotsTxt).toContain('Sitemap: https://bugsnip.com/sitemap.xml');

    // Check sitemap.xml
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('https://bugsnip.com/media/svg-png-converter');
  });
});
