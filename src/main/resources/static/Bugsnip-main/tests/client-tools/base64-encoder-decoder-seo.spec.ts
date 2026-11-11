import { test, expect } from '@playwright/test';

test.describe('Base64 Encoder & Decoder SEO & Technical Checks (/dev/base64-encoder-decoder)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dev/base64-encoder-decoder');
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Meta Title and Description validity', async ({ page }) => {
    const title = await page.title();
    expect(title).toBe('Base64 Encoder & Decoder Online (100% Secure) | Bugsnip');
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.startsWith('Base64 Encoder & Decoder')).toBe(true);
    expect(title.endsWith('Bugsnip')).toBe(true);

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBeTruthy();
    expect(description).toBe('Encode text or files to Base64 and decode Base64 strings instantly online. 100% client-side and free — your data never leaves your browser.');
    expect(description!.length).toBeGreaterThanOrEqual(135);
    expect(description!.length).toBeLessThanOrEqual(165);
  });

  test('SEO-2: Canonical URL, OpenGraph, and Twitter Meta Tags', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/dev/base64-encoder-decoder');

    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBe('Base64 Encoder & Decoder Online (100% Secure) | Bugsnip');

    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    expect(ogDesc).toBe('Encode text or files to Base64 and decode Base64 strings instantly online. 100% client-side and free — your data never leaves your browser.');

    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    expect(ogUrl).toBe('https://bugsnip.com/dev/base64-encoder-decoder');

    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    expect(ogType).toBe('website');

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(twitterCard).toBe('summary_large_image');

    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    expect(twitterTitle).toBe('Base64 Encoder & Decoder Online (100% Secure) | Bugsnip');

    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');
    expect(twitterDesc).toBe('Encode text or files to Base64 and decode Base64 strings instantly online. 100% client-side and free — your data never leaves your browser.');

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
    expect(webApp.name).toBe('Base64 Encoder & Decoder');
    expect(webApp.applicationCategory).toBe('DeveloperApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers.price).toBe('0');
    expect(webApp.offers.priceCurrency).toBe('USD');
    expect(webApp.url).toBe('https://bugsnip.com/dev/base64-encoder-decoder');
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(5);

    // 2. BreadcrumbList Schema
    const breadcrumb = schema['@graph'].find((item: any) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeDefined();
    expect(breadcrumb.itemListElement.length).toBe(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Developer Tools');
    expect(breadcrumb.itemListElement[2].name).toBe('Base64 Encoder & Decoder');

    // 3. FAQPage Schema
    const faqPage = schema['@graph'].find((item: any) => item['@type'] === 'FAQPage');
    expect(faqPage).toBeDefined();
    expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(4);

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
    const h1s = page.locator('h1');
    await expect(h1s).toHaveCount(1);
    await expect(h1s.first()).toHaveText('Base64 Encoder & Decoder');

    const h2s = await page.locator('h2').allTextContents();
    expect(h2s.some(h => h.includes('How to Use the Base64 Encoder & Decoder'))).toBe(true);
    expect(h2s.some(h => h.includes("Key Features of Bugsnip's Base64 Encoder & Decoder"))).toBe(true);
    expect(h2s.some(h => h.includes('Understanding Base64 Encoding & Data Privacy'))).toBe(true);
    expect(h2s.some(h => h.includes('Related Developer Utilities'))).toBe(true);
    expect(h2s.some(h => h.includes('Frequently Asked Questions'))).toBe(true);
  });

  test('SEO-5: Breadcrumb & Contextual Internal Links', async ({ page }) => {
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toContainText('Home');
    await expect(breadcrumbNav.locator('a[href="/dev"]')).toContainText('Developer Tools');
    await expect(breadcrumbNav.locator('span[aria-current="page"]')).toContainText('Base64 Encoder & Decoder');

    // Related tools internal links
    const relatedLinks = await page.locator('a[href^="/dev/"]').all();
    expect(relatedLinks.length).toBeGreaterThanOrEqual(4);

    const hrefs = await Promise.all(relatedLinks.map(l => l.getAttribute('href')));
    expect(hrefs).toContain('/dev/jwt-decoder-encoder');
    expect(hrefs).toContain('/dev/json-formatter');
    expect(hrefs).toContain('/dev/hash-generator');
    expect(hrefs).toContain('/dev/json-to-csv');
  });

  test('SEO-6: Sitemap inclusion & Redirects', async ({ request }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('<loc>https://bugsnip.com/dev/base64-encoder-decoder</loc>');

    // Redirect tests
    const devAliasRes = await request.get('/developer/base64-encoder-decoder', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(devAliasRes.status());
    expect(devAliasRes.headers()['location']).toBe('/dev/base64-encoder-decoder');

    const rootAliasRes = await request.get('/base64-encoder-decoder', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(rootAliasRes.status());
    expect(rootAliasRes.headers()['location']).toBe('/dev/base64-encoder-decoder');

    const utilitiesAliasRes = await request.get('/utilities/base64-encoder-decoder', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(utilitiesAliasRes.status());
    expect(utilitiesAliasRes.headers()['location']).toBe('/dev/base64-encoder-decoder');

    const toolsAliasRes = await request.get('/tools/base64-encoder-decoder', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(toolsAliasRes.status());
    expect(toolsAliasRes.headers()['location']).toBe('/dev/base64-encoder-decoder');
  });

  test('SEO-7: Tool Interactive Functionality & Encoding/Decoding integrity', async ({ page }) => {
    const inputArea = page.locator('#encode-text-input');
    const outputArea = page.locator('#encode-output-text');

    // 1. Text encoding test
    await inputArea.fill('Hello World');
    await inputArea.dispatchEvent('input');
    await expect(outputArea).toHaveValue('SGVsbG8gV29ybGQ=');

    // 2. UTF-8 & Emoji support test
    await inputArea.fill('🚀 Bugsnip ⚡');
    await inputArea.dispatchEvent('input');
    const encodedEmoji = await outputArea.inputValue();
    expect(encodedEmoji).toBeTruthy();

    // 3. Mode Switch: Decode mode
    const decodeTab = page.locator('#tab-decode-btn');
    await decodeTab.click();

    const decodeInput = page.locator('#decode-text-input');
    const decodeOutput = page.locator('#decode-output-text');

    await decodeInput.fill('SGVsbG8gV29ybGQ=');
    await decodeInput.dispatchEvent('input');
    await expect(decodeOutput).toHaveValue('Hello World');

    // 4. Decode the emoji string back
    await decodeInput.fill(encodedEmoji);
    await decodeInput.dispatchEvent('input');
    await expect(decodeOutput).toHaveValue('🚀 Bugsnip ⚡');
  });
});
