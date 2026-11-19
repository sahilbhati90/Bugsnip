import { test, expect } from '@playwright/test';

test.describe('SEO & Metadata Audit: Image Format Converter (/media/image-format-converter)', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/media/image-format-converter');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Title tag contains primary keyword near start, is under ~60 characters, and ends with Bugsnip', async ({ page }) => {
    const title = await page.title();
    
    // Primary keyword near start
    expect(title.toLowerCase()).toMatch(/^image format converter/);
    
    // Length under ~60 characters (allow slight variance for readability)
    expect(title.length).toBeLessThanOrEqual(65);
    expect(title.length).toBeGreaterThanOrEqual(30);
    
    // Brand name at end
    expect(title).toMatch(/\|\s*Bugsnip$/i);
  });

  test('SEO-2: Meta description is between 140-165 characters, includes primary keyword naturally, and states core benefit', async ({ page }) => {
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).not.toBeNull();
    expect(description!.length).toBeGreaterThanOrEqual(140);
    expect(description!.length).toBeLessThanOrEqual(165);

    // Natural keywords & benefits
    const lower = description!.toLowerCase();
    expect(lower).toContain('convert');
    expect(lower).toContain('png');
    expect(lower).toContain('jpg');
    expect(lower).toContain('webp');
    expect(lower).toContain('zero server upload');
  });

  test('SEO-3: Canonical URL tag points to clean primary page URL', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/media/image-format-converter');
  });

  test('SEO-4: OpenGraph and Twitter Card social meta tags are present and accurately populated', async ({ page }) => {
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');

    expect(ogTitle).toContain('Image Format Converter');
    expect(ogDesc).toContain('Convert');
    expect(ogType).toBe('website');
    expect(ogUrl).toBe('https://bugsnip.com/media/image-format-converter');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');

    expect(twitterCard).toBe('summary_large_image');
    expect(twitterTitle).toContain('Image Format Converter');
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
    expect(webApp.name).toContain('Image Format Converter');
    expect(webApp.applicationCategory).toBe('MultimediaApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers).toEqual(expect.objectContaining({ price: '0' }));

    // 2. BreadcrumbList Schema
    const breadcrumb = parsedGraph.find((item) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement).toHaveLength(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Media Utilities');
    expect(breadcrumb.itemListElement[2].name).toBe('Image Format Converter');

    // 3. FAQPage Schema
    const faqPage = parsedGraph.find((item) => item['@type'] === 'FAQPage');
    expect(faqPage).toBeTruthy();
    expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(4);
    expect(faqPage.mainEntity[0].name).toBeTruthy();
    expect(faqPage.mainEntity[0].acceptedAnswer.text).toBeTruthy();
  });

  test('SEO-6: Heading structure has exactly one h1 and logical h2/h3 hierarchy', async ({ page }) => {
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1);

    const h1Text = await page.locator('h1').textContent();
    expect(h1Text?.trim()).toBe('Image Format Converter');

    const h2Count = await page.locator('h2').count();
    expect(h2Count).toBeGreaterThanOrEqual(3);

    // Verify key sections are h2
    const h2Texts = await page.locator('h2').allTextContents();
    const joinedH2 = h2Texts.join(' ');
    expect(joinedH2).toContain('Why Choose Bugsnip Image Format Converter');
    expect(joinedH2).toContain('How In-Browser Image Format Conversion Works');
    expect(joinedH2).toContain('Related Free Media');
    expect(joinedH2).toContain('Frequently Asked Questions');
  });

  test('SEO-7: Visible breadcrumb and contextual internal links to related tools exist and are valid', async ({ page }) => {
    // Breadcrumb navigation
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/media"]')).toBeVisible();

    // Internal links to related tools within main content area
    const compressorLink = page.locator('main a[href="/media/image-compressor"]');
    await expect(compressorLink.first()).toBeVisible();

    const cropResizeLink = page.locator('main a[href="/media/crop-resize-image"]');
    await expect(cropResizeLink.first()).toBeVisible();

    const svgPngLink = page.locator('main a[href="/media/svg-png-converter"]');
    await expect(svgPngLink.first()).toBeVisible();
  });

  test('SEO-8: Informational guide content is present on page beyond UI shell', async ({ page }) => {
    const guideSection = page.locator('text=How In-Browser Image Format Conversion Works');
    await expect(guideSection).toBeVisible();

    const step1 = page.locator('text=1. Image Bitmap Decoding');
    await expect(step1).toBeVisible();

    const step2 = page.locator('text=2. Offscreen Canvas Re-Encoding');
    await expect(step2).toBeVisible();

    const step3 = page.locator('text=3. Instant Export & Bulk ZIP');
    await expect(step3).toBeVisible();
  });

  test('SEO-9: robots.txt and sitemap.xml endpoints are available and index image-format-converter', async ({ request }) => {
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
    expect(sitemapXml).toContain('https://bugsnip.com/media/image-format-converter');
    expect(sitemapXml).toContain('<urlset');
  });
});
