import { test, expect } from '@playwright/test';

test.describe('SEO Validation: Video to GIF Converter (/media/video-to-gif)', () => {
  test('Page returns 200 and has correct Meta Tags & OpenGraph / Twitter Cards', async ({ page }) => {
    const response = await page.goto('/media/video-to-gif');
    expect(response?.status()).toBe(200);

    // 1. Title tag verification
    const title = await page.title();
    expect(title).toBe('Video to GIF Converter Online — Bugsnip');
    expect(title.startsWith('Video to GIF Converter')).toBe(true);
    expect(title.endsWith('Bugsnip')).toBe(true);
    expect(title.length).toBeLessThanOrEqual(60);

    // 2. Meta description verification
    const metaDescription = await page.locator('meta[name="description"]').getAttribute('content');
    expect(metaDescription).toBeTruthy();
    expect(metaDescription!.length).toBeGreaterThanOrEqual(140);
    expect(metaDescription!.length).toBeLessThanOrEqual(165);
    expect(metaDescription!.toLowerCase()).toContain('video to gif');
    expect(metaDescription).toContain('MP4 and WebM');

    // 3. Canonical URL
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/media/video-to-gif');

    // 4. OpenGraph tags
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBe('Video to GIF Converter Online — Bugsnip');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    expect(ogDesc).toBe(metaDescription);
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    expect(ogUrl).toBe('https://bugsnip.com/media/video-to-gif');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    expect(ogType).toBe('website');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toBeTruthy();

    // 5. Twitter Card tags
    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(twitterCard).toBe('summary_large_image');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    expect(twitterTitle).toBe('Video to GIF Converter Online — Bugsnip');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');
    expect(twitterDesc).toBe(metaDescription);

    // 6. Robots meta tag
    const robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robots).toContain('index, follow');
    expect(robots).not.toContain('noindex');
  });

  test('Heading Hierarchy: Single H1 and correct H2/H3 structure', async ({ page }) => {
    await page.goto('/media/video-to-gif');
    await page.waitForLoadState('domcontentloaded');

    // Exactly one visible page <h1> in main content
    const mainH1 = page.locator('main h1');
    await expect(mainH1).toHaveCount(1);
    const h1Text = (await mainH1.first().textContent())?.trim();
    expect(h1Text).toBe('Video to GIF Converter Online');

    const visibleH1s = page.locator('h1:visible');
    await expect(visibleH1s).toHaveCount(1);

    // H2 section headings
    const h2Elements = page.locator('h2');
    const h2Count = await h2Elements.count();
    expect(h2Count).toBeGreaterThanOrEqual(4);

    const h2Texts = await h2Elements.allTextContents();
    expect(h2Texts.some(t => t.includes('Why Choose Bugsnip Video to GIF Converter?'))).toBe(true);
    expect(h2Texts.some(t => t.includes('How to Convert Video to Animated GIF Online'))).toBe(true);
    expect(h2Texts.some(t => t.includes('Related Free Media & Developer Tools'))).toBe(true);
    expect(h2Texts.some(t => t.includes('Frequently Asked Questions'))).toBe(true);

    // H3 headings
    const h3Elements = page.locator('h3');
    const h3Count = await h3Elements.count();
    expect(h3Count).toBeGreaterThanOrEqual(8);
  });

  test('JSON-LD Schema matches visible page content (WebApplication, BreadcrumbList, FAQPage)', async ({ page }) => {
    await page.goto('/media/video-to-gif');

    const jsonLdScript = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(jsonLdScript).toBeTruthy();

    const parsedJsonLd = JSON.parse(jsonLdScript!);
    const graph = parsedJsonLd['@graph'];
    expect(Array.isArray(graph)).toBe(true);

    // 1. WebApplication Schema
    const webApp = graph.find((item: any) => item['@type'] === 'WebApplication');
    expect(webApp).toBeTruthy();
    expect(webApp.name).toBe('Video to GIF Converter — Bugsnip');
    expect(webApp.applicationCategory).toBe('MultimediaApplication');
    expect(webApp.offers.price).toBe('0');
    expect(webApp.offers.priceCurrency).toBe('USD');
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(5);

    // 2. BreadcrumbList Schema
    const breadcrumb = graph.find((item: any) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement).toHaveLength(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[0].item).toBe('https://bugsnip.com');
    expect(breadcrumb.itemListElement[1].name).toBe('Media Utilities');
    expect(breadcrumb.itemListElement[1].item).toBe('https://bugsnip.com/media');
    expect(breadcrumb.itemListElement[2].name).toBe('Video to GIF Converter');
    expect(breadcrumb.itemListElement[2].item).toBe('https://bugsnip.com/media/video-to-gif');

    // 3. FAQPage Schema vs Visible FAQs
    const faqSchema = graph.find((item: any) => item['@type'] === 'FAQPage');
    expect(faqSchema).toBeTruthy();
    expect(faqSchema.mainEntity.length).toBeGreaterThanOrEqual(5);

    // Match FAQ Schema directly with visible FAQ accordion details elements
    const detailsElements = page.locator('details');
    const visibleDetailsCount = await detailsElements.count();
    expect(visibleDetailsCount).toBe(faqSchema.mainEntity.length);

    for (let i = 0; i < visibleDetailsCount; i++) {
      const summaryText = await detailsElements.nth(i).locator('summary').textContent();
      const answerText = await detailsElements.nth(i).locator('div').textContent();
      const schemaItem = faqSchema.mainEntity[i];

      expect(summaryText).toContain(schemaItem.name);
      expect(answerText?.trim()).toBe(schemaItem.acceptedAnswer.text.trim());
    }
  });

  test('Internal Linking and Breadcrumb navigation', async ({ page }) => {
    await page.goto('/media/video-to-gif');

    // Visible Breadcrumb links
    const homeLink = page.locator('nav[aria-label="Breadcrumb"] a[href="/"]');
    await expect(homeLink).toBeVisible();
    const mediaLink = page.locator('nav[aria-label="Breadcrumb"] a[href="/media"]');
    await expect(mediaLink).toBeVisible();

    // Related tools contextual links
    const relatedLinks = page.locator('a[href="/media/audio-trimmer"], a[href="/media/image-compressor"], a[href="/media/image-format-converter"], a[href="/media/crop-resize-image"]');
    const count = await relatedLinks.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test('Sitemap.xml and robots.txt checks', async ({ request }) => {
    // Check sitemap
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('<loc>https://bugsnip.com/media/video-to-gif</loc>');
    expect(sitemapText).not.toContain('<loc>https://bugsnip.com/tools/video-to-gif</loc>');

    // Check robots.txt
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain('Allow: /');
    expect(robotsText).toContain('Sitemap: https://bugsnip.com/sitemap.xml');
  });
});
