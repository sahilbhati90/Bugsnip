import { test, expect } from '@playwright/test';

test.describe('SEO & Metadata Audit: Word Counter (/student/word-counter)', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/student/word-counter');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Title tag contains primary keyword near start, is under ~60 characters, and ends with Bugsnip', async ({ page }) => {
    const title = await page.title();
    
    // Primary keyword near start
    expect(title.toLowerCase()).toMatch(/^word counter/);
    
    // Length under ~60 characters
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.length).toBeGreaterThanOrEqual(25);
    
    // Brand name at end
    expect(title).toMatch(/[|—]\s*Bugsnip$/i);
  });

  test('SEO-2: Meta description is between 140-165 characters, includes primary keyword naturally, and states core privacy/feature benefit', async ({ page }) => {
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).not.toBeNull();
    expect(description!.length).toBeGreaterThanOrEqual(140);
    expect(description!.length).toBeLessThanOrEqual(165);

    // Natural keywords & benefits
    const lower = description!.toLowerCase();
    expect(lower).toContain('word');
    expect(lower).toContain('character');
    expect(lower).toContain('sentence');
    expect(lower).toContain('private');
  });

  test('SEO-3: Canonical URL tag points to clean primary page URL', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/student/word-counter');
  });

  test('SEO-4: OpenGraph and Twitter Card social meta tags are present and accurately populated', async ({ page }) => {
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');

    expect(ogTitle).toContain('Word Counter');
    expect(ogDesc).toContain('words');
    expect(ogType).toBe('website');
    expect(ogUrl).toBe('https://bugsnip.com/student/word-counter');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');

    expect(twitterCard).toBe('summary_large_image');
    expect(twitterTitle).toContain('Word Counter');
    expect(twitterDesc).toBeTruthy();
  });

  test('SEO-5: JSON-LD Structured Data contains valid WebApplication, BreadcrumbList, and FAQPage schema', async ({ page }) => {
    const jsonLdScripts = await page.locator('script[type="application/ld+json"]').all();
    expect(jsonLdScripts.length).toBe(1); // Single clean schema block in head

    const content = await jsonLdScripts[0].textContent();
    expect(content).toBeTruthy();
    const parsed = JSON.parse(content!);
    expect(parsed['@graph']).toBeTruthy();
    const parsedGraph: any[] = parsed['@graph'];

    // 1. WebApplication Schema
    const webApp = parsedGraph.find((item) => item['@type'] === 'WebApplication' || item['@type'] === 'SoftwareApplication');
    expect(webApp).toBeTruthy();
    expect(webApp.name).toContain('Word Counter');
    expect(webApp.applicationCategory).toBe('UtilitiesApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers).toEqual(expect.objectContaining({ price: '0', priceCurrency: 'USD' }));
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(4);

    // 2. BreadcrumbList Schema
    const breadcrumb = parsedGraph.find((item) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement).toHaveLength(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Student & Academic Utilities');
    expect(breadcrumb.itemListElement[2].name).toBe('Word Counter');

    // 3. FAQPage Schema
    const faqPage = parsedGraph.find((item) => item['@type'] === 'FAQPage');
    expect(faqPage).toBeTruthy();
    expect(faqPage.mainEntity.length).toBeGreaterThanOrEqual(6);
    expect(faqPage.mainEntity[0].name).toBeTruthy();
    expect(faqPage.mainEntity[0].acceptedAnswer.text).toBeTruthy();
  });

  test('SEO-6: Heading structure has exactly one h1 and logical h2/h3 hierarchy', async ({ page }) => {
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1);

    const h1Text = await page.locator('h1').textContent();
    expect(h1Text?.trim()).toContain('Word Counter & Character Count Online');

    const h2Count = await page.locator('h2').count();
    expect(h2Count).toBeGreaterThanOrEqual(4);

    // Verify key sections are h2
    const h2Texts = await page.locator('h2').allTextContents();
    const joinedH2 = h2Texts.join(' ');
    expect(joinedH2).toContain('How to Use the Free Word Counter');
    expect(joinedH2).toContain('Key Text Statistics & Analysis Metrics');
    expect(joinedH2).toContain("Why Use Bugsnip's Client-Side Word Counter?");
    expect(joinedH2).toContain('Frequently Asked Questions');
    expect(joinedH2).toContain('Related Academic & Document Utilities');
  });

  test('SEO-7: Visible breadcrumb and contextual internal links to related tools exist and are valid', async ({ page }) => {
    // Breadcrumb navigation
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/student"]')).toBeVisible();

    // Internal links to related tools within main content area
    const cleanTextLink = page.locator('main a[href="/student/clean-text"]');
    await expect(cleanTextLink.first()).toBeVisible();

    const caseConverterLink = page.locator('main a[href="/student/text-case-converter"]');
    await expect(caseConverterLink.first()).toBeVisible();

    const pdfWordLink = page.locator('main a[href="/student/pdf-word-converter"]');
    await expect(pdfWordLink.first()).toBeVisible();
  });

  test('SEO-8: Informational guide content and FAQ questions are visible to users', async ({ page }) => {
    const howToSection = page.getByRole('heading', { name: 'How to Use the Free Word Counter' });
    await expect(howToSection).toBeVisible();

    const step1 = page.getByRole('heading', { name: 'Type or Paste Your Text' });
    await expect(step1).toBeVisible();

    const step2 = page.getByRole('heading', { name: 'View Live Text Statistics' });
    await expect(step2).toBeVisible();

    const step3 = page.getByRole('heading', { name: 'Track Goals or Export Report' });
    await expect(step3).toBeVisible();

    // Verify FAQ accordion items are visible
    const faqDetails = page.locator('details');
    expect(await faqDetails.count()).toBeGreaterThanOrEqual(6);
  });

  test('SEO-9: robots.txt and sitemap.xml endpoints are available and index word-counter', async ({ request }) => {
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
    expect(sitemapXml).toContain('https://bugsnip.com/student/word-counter');
    expect(sitemapXml).toContain('<urlset');
  });

  test('Tool functionality: Real-time typing, sample text, and clear button work accurately', async ({ page }) => {
    const textarea = page.locator('#text-input-area');
    const statWords = page.locator('#stat-words');
    const statCharsWith = page.locator('#stat-chars-with');
    const statCharsNo = page.locator('#stat-chars-no');
    const statSentences = page.locator('#stat-sentences');
    const sampleBtn = page.locator('#sample-text-btn');
    const clearBtn = page.locator('#clear-text-btn');

    // Type a specific sentence
    await textarea.fill('Hello world! Welcome to Bugsnip online word counter.');
    await page.waitForTimeout(300);

    // Verify stats
    await expect(statWords).toHaveText('8');
    await expect(statSentences).toHaveText('2');
    await expect(statCharsWith).toHaveText('52');
    await expect(statCharsNo).toHaveText('45');

    // Click sample text button
    await sampleBtn.click();
    await page.waitForTimeout(300);
    const wordCountSample = await statWords.textContent();
    expect(parseInt(wordCountSample || '0', 10)).toBeGreaterThan(50);

    // Click clear text button
    await clearBtn.click();
    await page.waitForTimeout(300);
    await expect(statWords).toHaveText('0');
    await expect(statCharsWith).toHaveText('0');
    await expect(statCharsNo).toHaveText('0');
  });
});
