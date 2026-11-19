import { test, expect } from '@playwright/test';

test.describe('HTML to Markdown Converter SEO & Technical Checks (/dev/html-to-markdown)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dev/html-to-markdown');
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Meta Title and Description validity', async ({ page }) => {
    const title = await page.title();
    expect(title).toBe('HTML to Markdown Converter Online (100% Free) | Bugsnip');
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.startsWith('HTML to Markdown Converter')).toBe(true);
    expect(title.endsWith('Bugsnip')).toBe(true);

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBeTruthy();
    expect(description).toBe('Convert HTML code and web snippets into clean Markdown text instantly in your browser. 100% free and client-side — no code uploaded to servers.');
    expect(description!.length).toBeGreaterThanOrEqual(140);
    expect(description!.length).toBeLessThanOrEqual(165);
  });

  test('SEO-2: Canonical URL, OpenGraph, and Twitter Meta Tags', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/dev/html-to-markdown');

    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBe('HTML to Markdown Converter Online (100% Free) | Bugsnip');

    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    expect(ogDesc).toBe('Convert HTML code and web snippets into clean Markdown text instantly in your browser. 100% free and client-side — no code uploaded to servers.');

    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    expect(ogUrl).toBe('https://bugsnip.com/dev/html-to-markdown');

    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    expect(ogType).toBe('website');

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(twitterCard).toBe('summary_large_image');

    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    expect(twitterTitle).toBe('HTML to Markdown Converter Online (100% Free) | Bugsnip');

    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');
    expect(twitterDesc).toBe('Convert HTML code and web snippets into clean Markdown text instantly in your browser. 100% free and client-side — no code uploaded to servers.');

    const robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robots).toContain('index');
    expect(robots).not.toContain('noindex');
  });

  test('SEO-3: Structured Data (JSON-LD) Validation & FAQ matching', async ({ page }) => {
    const jsonLdScript = page.locator('script[type="application/ld+json"]');
    await expect(jsonLdScript).toHaveCount(1);

    const scriptContent = await jsonLdScript.textContent();
    expect(scriptContent).toBeTruthy();
    const schema = JSON.parse(scriptContent!);

    expect(schema['@context']).toBe('https://schema.org');
    expect(Array.isArray(schema['@graph'])).toBe(true);

    // 1. WebApplication Schema
    const webApp = schema['@graph'].find((item: any) => item['@type'] === 'WebApplication');
    expect(webApp).toBeDefined();
    expect(webApp.name).toBe('HTML to Markdown Converter');
    expect(webApp.applicationCategory).toBe('DeveloperApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers.price).toBe('0');
    expect(webApp.offers.priceCurrency).toBe('USD');
    expect(webApp.url).toBe('https://bugsnip.com/dev/html-to-markdown');
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(5);

    // 2. BreadcrumbList Schema
    const breadcrumb = schema['@graph'].find((item: any) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeDefined();
    expect(breadcrumb.itemListElement.length).toBe(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Developer Tools');
    expect(breadcrumb.itemListElement[2].name).toBe('HTML to Markdown Converter');

    // 3. FAQPage Schema
    const faqPage = schema['@graph'].find((item: any) => item['@type'] === 'FAQPage');
    expect(faqPage).toBeDefined();
    expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(5);

    // Match FAQ Schema with Visible FAQs in UI
    const visibleFaqSummaries = await page.locator('details summary span span:last-child').allTextContents();
    expect(visibleFaqSummaries.length).toBe(faqPage.mainEntity.length);

    for (let i = 0; i < faqPage.mainEntity.length; i++) {
      const schemaQ = faqPage.mainEntity[i].name;
      const visibleQ = visibleFaqSummaries[i].trim();
      expect(visibleQ).toBe(schemaQ);
    }
  });

  test('SEO-4: Heading Hierarchy & Semantic HTML', async ({ page }) => {
    // Exactly one visible page <h1> in main content
    const mainH1 = page.locator('main h1');
    await expect(mainH1).toHaveCount(1);
    await expect(mainH1.first()).toHaveText('HTML to Markdown Converter');

    const visibleH1s = page.locator('h1:visible');
    await expect(visibleH1s).toHaveCount(1);

    const h2s = await page.locator('h2').allTextContents();
    expect(h2s.some(h => h.includes('How to Convert HTML to Markdown'))).toBe(true);
    expect(h2s.some(h => h.includes("Key Features of Bugsnip's HTML to Markdown Converter"))).toBe(true);
    expect(h2s.some(h => h.includes('Supported HTML Elements & Tag Mapping Reference'))).toBe(true);
    expect(h2s.some(h => h.includes('Related Developer & Documentation Utilities'))).toBe(true);
    expect(h2s.some(h => h.includes('Frequently Asked Questions'))).toBe(true);
  });

  test('SEO-5: Breadcrumb & Contextual Internal Links', async ({ page }) => {
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toContainText('Home');
    await expect(breadcrumbNav.locator('a[href="/dev"]')).toContainText('Developer Tools');
    await expect(breadcrumbNav.locator('span[aria-current="page"]')).toContainText('HTML to Markdown Converter');

    // Related tools internal links
    const relatedLinks = await page.locator('a[href^="/dev/"]').all();
    expect(relatedLinks.length).toBeGreaterThanOrEqual(4);

    const hrefs = await Promise.all(relatedLinks.map(l => l.getAttribute('href')));
    expect(hrefs).toContain('/dev/pdf-to-markdown');
    expect(hrefs).toContain('/dev/readme-generator');
    expect(hrefs).toContain('/dev/json-formatter');
    expect(hrefs).toContain('/dev/base64-encoder-decoder');
  });

  test('SEO-6: Sitemap inclusion & Redirects', async ({ request }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('<loc>https://bugsnip.com/dev/html-to-markdown</loc>');

    // Redirect tests for aliases
    const rootAliasRes = await request.get('/html-to-markdown', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(rootAliasRes.status());
    expect(rootAliasRes.headers()['location']).toBe('/dev/html-to-markdown');

    const devAliasRes = await request.get('/developer/html-to-markdown', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(devAliasRes.status());
    expect(devAliasRes.headers()['location']).toBe('/dev/html-to-markdown');

    const converterAliasRes = await request.get('/converters/html-to-markdown', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(converterAliasRes.status());
    expect(converterAliasRes.headers()['location']).toBe('/dev/html-to-markdown');
  });

  test('SEO-7: Interactive Tool Functionality & Output Generation', async ({ page }) => {
    const inputArea = page.locator('#htm-html-input');
    const outputArea = page.locator('#htm-md-output');
    const copyBtn = page.locator('#htm-copy-btn');
    const downloadBtn = page.locator('#htm-download-btn');

    // Default sample should be loaded and output generated
    await expect(inputArea).not.toBeEmpty();
    await expect(outputArea).not.toBeEmpty();
    const outputText = await outputArea.inputValue();
    expect(outputText).toContain('# Welcome to Bugsnip HTML to Markdown Converter');
    expect(outputText).toContain('```typescript');
    expect(outputText).toContain('| Feature | Bugsnip Client-Side | Server Converters |');

    await expect(copyBtn).toBeEnabled();
    await expect(downloadBtn).toBeEnabled();

    // Test custom input conversion
    await inputArea.fill('<h2>Test Subtitle</h2><p>Here is a <a href="https://example.com">link</a> and <strong>bold text</strong>.</p>');
    await page.waitForTimeout(300);

    const convertedText = await outputArea.inputValue();
    expect(convertedText).toContain('## Test Subtitle');
    expect(convertedText).toContain('[link](https://example.com)');
    expect(convertedText).toContain('**bold text**');
  });
});
