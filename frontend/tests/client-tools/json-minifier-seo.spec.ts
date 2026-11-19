import { test, expect } from '@playwright/test';

test.describe('JSON Minifier SEO & Technical Checks (/dev/json-minifier)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dev/json-minifier');
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Meta Title and Description validity', async ({ page }) => {
    const title = await page.title();
    expect(title).toBe('JSON Minifier Online – Minify JSON | Bugsnip');
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.startsWith('JSON Minifier')).toBe(true);
    expect(title.endsWith('Bugsnip')).toBe(true);

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBeTruthy();
    expect(description).toBe('Minify JSON online with this free JSON Minifier. Remove unnecessary whitespace and reduce payload size directly in your browser with zero server uploads.');
    expect(description!.length).toBeGreaterThanOrEqual(140);
    expect(description!.length).toBeLessThanOrEqual(165);
  });

  test('SEO-2: Canonical URL, OpenGraph, and Twitter Meta Tags', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/dev/json-minifier');

    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBe('JSON Minifier Online – Minify JSON | Bugsnip');

    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    expect(ogDesc).toBe('Minify JSON online with this free JSON Minifier. Remove unnecessary whitespace and reduce payload size directly in your browser with zero server uploads.');

    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    expect(ogUrl).toBe('https://bugsnip.com/dev/json-minifier');

    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    expect(ogType).toBe('website');

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(twitterCard).toBe('summary_large_image');

    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    expect(twitterTitle).toBe('JSON Minifier Online – Minify JSON | Bugsnip');

    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');
    expect(twitterDesc).toBe('Minify JSON online with this free JSON Minifier. Remove unnecessary whitespace and reduce payload size directly in your browser with zero server uploads.');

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
    expect(webApp.name).toBe('JSON Minifier Online — Bugsnip');
    expect(webApp.applicationCategory).toBe('DeveloperApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers.price).toBe('0');
    expect(webApp.offers.priceCurrency).toBe('USD');
    expect(webApp.url).toBe('https://bugsnip.com/dev/json-minifier');
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(5);

    // 2. BreadcrumbList Schema
    const breadcrumb = schema['@graph'].find((item: any) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeDefined();
    expect(breadcrumb.itemListElement.length).toBe(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Developer Tools');
    expect(breadcrumb.itemListElement[2].name).toBe('JSON Minifier');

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
    await expect(h1s.first()).toHaveText('JSON Minifier Online');

    const h2s = await page.locator('h2').allTextContents();
    expect(h2s.some(h => h.includes('How to Minify JSON Online'))).toBe(true);
    expect(h2s.some(h => h.includes("Key Features of Bugsnip's JSON Minifier"))).toBe(true);
    expect(h2s.some(h => h.includes('Understanding JSON Minification vs. Compression'))).toBe(true);
    expect(h2s.some(h => h.includes('Related Developer Utilities'))).toBe(true);
    expect(h2s.some(h => h.includes('Frequently Asked Questions'))).toBe(true);
  });

  test('SEO-5: Breadcrumb & Contextual Internal Links', async ({ page }) => {
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toContainText('Home');
    await expect(breadcrumbNav.locator('a[href="/dev"]')).toContainText('Developer Tools');
    await expect(breadcrumbNav.locator('span[aria-current="page"]')).toContainText('JSON Minifier');

    // Related tools internal links
    const relatedLinks = await page.locator('a[href^="/dev/"]').all();
    expect(relatedLinks.length).toBeGreaterThanOrEqual(4);

    const hrefs = await Promise.all(relatedLinks.map(l => l.getAttribute('href')));
    expect(hrefs).toContain('/dev/json-formatter');
    expect(hrefs).toContain('/dev/json-to-csv');
    expect(hrefs).toContain('/dev/base64-encoder-decoder');
    expect(hrefs).toContain('/dev/jwt-decoder-encoder');
  });

  test('SEO-6: Sitemap inclusion & Redirects', async ({ request }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('<loc>https://bugsnip.com/dev/json-minifier</loc>');

    // Redirect tests
    const devAliasRes = await request.get('/developer/json-minifier', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(devAliasRes.status());
    expect(devAliasRes.headers()['location']).toBe('/dev/json-minifier');

    const rootAliasRes = await request.get('/json-minifier', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(rootAliasRes.status());
    expect(rootAliasRes.headers()['location']).toBe('/dev/json-minifier');
  });
});
