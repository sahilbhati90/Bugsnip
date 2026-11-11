import { test, expect } from '@playwright/test';

test.describe('SEO Validation: PDF to Markdown Converter (/dev/pdf-to-markdown)', () => {
  test('SEO-1: Page returns 200 and has correct Meta Tags, OpenGraph, and Twitter Cards', async ({ page }) => {
    const response = await page.goto('/dev/pdf-to-markdown');
    expect(response?.status()).toBe(200);

    // 1. Title tag verification
    const title = await page.title();
    expect(title).toBe('PDF to Markdown Converter Online (100% Private) | Bugsnip');
    expect(title.length).toBeLessThanOrEqual(60);

    // 2. Meta description verification
    const metaDescription = await page.locator('meta[name="description"]').getAttribute('content');
    expect(metaDescription).toBe('Convert PDF documents to clean Markdown (.md) text instantly in your browser. 100% free and client-side — your files never get uploaded to any server.');
    expect(metaDescription?.length).toBeGreaterThanOrEqual(140);
    expect(metaDescription?.length).toBeLessThanOrEqual(160);

    // 3. Canonical URL
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/dev/pdf-to-markdown');

    // 4. OpenGraph tags
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBe('PDF to Markdown Converter Online (100% Private) | Bugsnip');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    expect(ogDesc).toBe(metaDescription);
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    expect(ogUrl).toBe('https://bugsnip.com/dev/pdf-to-markdown');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    expect(ogType).toBe('website');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toBeTruthy();

    // 5. Twitter Card tags
    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(twitterCard).toBe('summary_large_image');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    expect(twitterTitle).toBe('PDF to Markdown Converter Online (100% Private) | Bugsnip');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');
    expect(twitterDesc).toBe(metaDescription);

    // 6. Robots meta tag
    const robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robots).toContain('index, follow');
    expect(robots).not.toContain('noindex');
  });

  test('SEO-2: Heading Hierarchy: Exactly one H1 and proper H2/H3 structure', async ({ page }) => {
    await page.goto('/dev/pdf-to-markdown');
    await page.waitForLoadState('domcontentloaded');

    // Exactly one visible page <h1> in main content
    const mainH1 = page.locator('main h1');
    await expect(mainH1).toHaveCount(1);
    const h1Text = (await mainH1.first().textContent())?.trim();
    expect(h1Text).toBe('PDF to Markdown Converter');

    const visibleH1s = page.locator('h1:visible');
    await expect(visibleH1s).toHaveCount(1);

    // H2 section headings
    const h2Elements = page.locator('h2');
    const h2Count = await h2Elements.count();
    expect(h2Count).toBeGreaterThanOrEqual(4);

    const h2Texts = await h2Elements.allTextContents();
    expect(h2Texts.some(t => t.includes('How to Convert PDF to Markdown'))).toBe(true);
    expect(h2Texts.some(t => t.includes('Key Features of Bugsnip'))).toBe(true);
    expect(h2Texts.some(t => t.includes('Understanding In-Browser PDF Text Extraction'))).toBe(true);
    expect(h2Texts.some(t => t.includes('Related Document & Developer Utilities'))).toBe(true);
    expect(h2Texts.some(t => t.includes('Frequently Asked Questions'))).toBe(true);

    // H3 headings
    const h3Elements = page.locator('h3');
    const h3Count = await h3Elements.count();
    expect(h3Count).toBeGreaterThanOrEqual(6);
  });

  test('SEO-3: JSON-LD Schema graph contains WebApplication, BreadcrumbList, and FAQPage', async ({ page }) => {
    await page.goto('/dev/pdf-to-markdown');

    const jsonLdScript = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(jsonLdScript).toBeTruthy();

    const parsedJsonLd = JSON.parse(jsonLdScript!);
    const graph = parsedJsonLd['@graph'];
    expect(Array.isArray(graph)).toBe(true);

    // 1. WebApplication Schema
    const webApp = graph.find((item: any) => item['@type'] === 'WebApplication');
    expect(webApp).toBeTruthy();
    expect(webApp.name).toBe('PDF to Markdown Converter');
    expect(webApp.applicationCategory).toBe('UtilitiesApplication');
    expect(String(webApp.offers.price)).toBe('0');
    expect(webApp.offers.priceCurrency).toBe('USD');
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(5);

    // 2. BreadcrumbList Schema
    const breadcrumb = graph.find((item: any) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement.length).toBe(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Developer Tools');
    expect(breadcrumb.itemListElement[2].name).toBe('PDF to Markdown Converter');

    // 3. FAQPage Schema
    const faqPage = graph.find((item: any) => item['@type'] === 'FAQPage');
    expect(faqPage).toBeTruthy();
    expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(5);
    const questions = faqPage.mainEntity.map((q: any) => q.name);
    expect(questions.some((q: string) => q.includes('uploaded to a server'))).toBe(true);
    expect(questions.some((q: string) => q.includes('preserve headers'))).toBe(true);
  });

  test('SEO-4: Breadcrumbs and Contextual Internal Links', async ({ page }) => {
    await page.goto('/dev/pdf-to-markdown');

    // Breadcrumb navigation links
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/dev"]')).toBeVisible();

    // Related internal tool links
    const relatedLinks = page.locator('a[href^="/dev/"]');
    const hrefs = await relatedLinks.evaluateAll(links => links.map(l => l.getAttribute('href')));
    expect(hrefs).toContain('/dev/html-to-markdown');
    expect(hrefs).toContain('/dev/readme-generator');
    expect(hrefs).toContain('/dev/json-to-csv');
    expect(hrefs).toContain('/dev/base64-encoder-decoder');
  });

  test('SEO-5: Sitemap.xml and robots.txt inclusion', async ({ request }) => {
    // 1. Check sitemap
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('<loc>https://bugsnip.com/dev/pdf-to-markdown</loc>');

    // 2. Check robots.txt
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain('Sitemap: https://bugsnip.com/sitemap.xml');
    expect(robotsText).not.toContain('Disallow: /dev/pdf-to-markdown');
  });
});
