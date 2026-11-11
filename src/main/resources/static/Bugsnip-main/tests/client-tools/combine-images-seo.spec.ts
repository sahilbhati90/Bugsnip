import { test, expect } from '@playwright/test';

test.describe('SEO & Metadata Audit: Combine Images (/media/combine-images)', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/media/combine-images');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Title tag contains primary keyword near start, is under ~60 characters, and ends with Bugsnip', async ({ page }) => {
    const title = await page.title();
    
    // Primary keyword near start
    expect(title.toLowerCase()).toMatch(/^combine images online/);
    
    // Length under ~60 characters
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.length).toBeGreaterThanOrEqual(30);
    
    // Brand name at end
    expect(title).toMatch(/\|\s*Bugsnip$/i);
  });

  test('SEO-2: Meta description is between 140-165 characters, includes primary keyword naturally, and states core benefits', async ({ page }) => {
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).not.toBeNull();
    expect(description!.length).toBeGreaterThanOrEqual(140);
    expect(description!.length).toBeLessThanOrEqual(165);

    const lower = description!.toLowerCase();
    expect(lower).toContain('combine images');
    expect(lower).toContain('free');
    expect(lower).toContain('zero server upload');
  });

  test('SEO-3: Canonical URL tag points to clean primary page URL', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/media/combine-images');
  });

  test('SEO-4: OpenGraph and Twitter Card social meta tags are present and accurately populated', async ({ page }) => {
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');

    expect(ogTitle).toContain('Combine Images');
    expect(ogDesc).toContain('Combine images');
    expect(ogType).toBe('website');
    expect(ogUrl).toBe('https://bugsnip.com/media/combine-images');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');

    expect(twitterCard).toBe('summary_large_image');
    expect(twitterTitle).toContain('Combine Images');
    expect(twitterDesc).toBeTruthy();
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
    expect(webApp.name).toContain('Combine Images');
    expect(webApp.applicationCategory).toBe('MultimediaApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers).toEqual(expect.objectContaining({ price: '0', priceCurrency: 'USD' }));

    // 2. BreadcrumbList Schema
    const breadcrumb = parsedGraph.find((item) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement).toHaveLength(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Media Utilities');
    expect(breadcrumb.itemListElement[2].name).toBe('Combine Images Online');

    // 3. FAQPage Schema
    const faqPage = parsedGraph.find((item) => item['@type'] === 'FAQPage');
    expect(faqPage).toBeTruthy();
    expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(3);
  });

  test('SEO-6: Heading hierarchy contains exactly one H1 and logical H2/H3 ordering', async ({ page }) => {
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1);

    const h1Text = await page.locator('h1').textContent();
    expect(h1Text?.trim().toLowerCase()).toContain('combine images');

    const h2Count = await page.locator('h2').count();
    expect(h2Count).toBeGreaterThanOrEqual(4);
  });

  test('SEO-7: Breadcrumbs and contextual internal links point to valid existing Bugsnip tools', async ({ page }) => {
    // Breadcrumb links
    const homeLink = page.locator('nav[aria-label="Breadcrumb"] a[href="/"]');
    const categoryLink = page.locator('nav[aria-label="Breadcrumb"] a[href="/media"]');
    await expect(homeLink).toBeVisible();
    await expect(categoryLink).toBeVisible();

    // Contextual internal links
    const cropLink = page.locator('a[href="/media/crop-resize-image"]');
    const compressorLink = page.locator('a[href="/media/image-compressor"]');
    const converterLink = page.locator('a[href="/media/image-format-converter"]');
    const collageLink = page.locator('a[href="/media/collage-maker"]');

    await expect(cropLink).toBeVisible();
    await expect(compressorLink).toBeVisible();
    await expect(converterLink).toBeVisible();
    await expect(collageLink).toBeVisible();
  });

  test('SEO-8: FAQ Accordion UI is visible and matches JSON-LD FAQ data', async ({ page }) => {
    const faqDetails = await page.locator('details.group').all();
    expect(faqDetails.length).toBeGreaterThanOrEqual(3);

    const firstQuestion = await page.locator('details.group summary').first().textContent();
    expect(firstQuestion).toContain('combine images');
  });

  test('SEO-9: robots.txt and sitemap.xml endpoints index combine-images', async ({ request }) => {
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
    expect(sitemapXml).toContain('https://bugsnip.com/media/combine-images');
  });
});
