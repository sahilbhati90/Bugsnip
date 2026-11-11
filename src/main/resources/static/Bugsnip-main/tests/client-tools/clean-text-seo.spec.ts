import { test, expect } from '@playwright/test';

test.describe('SEO & Metadata Audit: Clean Text & Extra Space Remover (/student/clean-text)', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/student/clean-text');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Title tag contains primary keyword near start, is under ~60 characters, and ends with Bugsnip', async ({ page }) => {
    const title = await page.title();
    
    // Primary keyword near start
    expect(title.toLowerCase()).toMatch(/^(remove extra spaces|clean text|text cleaner)/);
    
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
    expect(lower).toContain('extra spaces');
    expect(lower).toContain('text cleaner');
    expect(lower).toContain('private');
  });

  test('SEO-3: Canonical URL tag points to clean primary page URL', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/student/clean-text');
  });

  test('SEO-4: OpenGraph and Twitter Card social meta tags are present and accurately populated', async ({ page }) => {
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');

    expect(ogTitle).toContain('Clean Text');
    expect(ogDesc).toContain('extra spaces');
    expect(ogType).toBe('website');
    expect(ogUrl).toBe('https://bugsnip.com/student/clean-text');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');

    expect(twitterCard).toBe('summary_large_image');
    expect(twitterTitle).toContain('Clean Text');
    expect(twitterDesc).toBeTruthy();
  });

  test('SEO-5: JSON-LD Structured Data contains valid WebApplication, BreadcrumbList, and FAQPage schema', async ({ page }) => {
    const jsonLdScripts = await page.locator('script[type="application/ld+json"]').all();
    expect(jsonLdScripts.length).toBe(1); // Single unified schema block

    const content = await jsonLdScripts[0].textContent();
    expect(content).toBeTruthy();
    const parsed = JSON.parse(content!);
    expect(parsed['@graph']).toBeTruthy();
    const parsedGraph: any[] = parsed['@graph'];

    // 1. WebApplication Schema
    const webApp = parsedGraph.find((item) => item['@type'] === 'WebApplication' || item['@type'] === 'SoftwareApplication');
    expect(webApp).toBeTruthy();
    expect(webApp.name).toContain('Clean Text');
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
    expect(breadcrumb.itemListElement[2].name).toBe('Clean Text & Extra Space Remover');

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
    expect(h1Text?.trim()).toContain('Remove Extra Spaces & Clean Text Online');

    const h2Count = await page.locator('h2').count();
    expect(h2Count).toBeGreaterThanOrEqual(4);

    // Verify key sections are h2
    const h2Texts = await page.locator('h2').allTextContents();
    const joinedH2 = h2Texts.join(' ');
    expect(joinedH2).toContain('How to Clean Text & Remove Extra Spaces');
    expect(joinedH2).toContain('Supported Text Cleaning Operations & Rules');
    expect(joinedH2).toContain("Why Use Bugsnip's Client-Side Text Cleaner?");
    expect(joinedH2).toContain('Related Academic & Document Utilities');
    expect(joinedH2).toContain('Frequently Asked Questions');
  });

  test('SEO-7: Visible breadcrumb and contextual internal links to related tools exist and are valid', async ({ page }) => {
    // Breadcrumb navigation
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/student"]')).toBeVisible();

    // Internal links to related tools within main content area
    const caseConverterLink = page.locator('main a[href="/student/text-case-converter"]');
    await expect(caseConverterLink.first()).toBeVisible();

    const wordCounterLink = page.locator('main a[href="/student/word-counter"]');
    await expect(wordCounterLink.first()).toBeVisible();

    const pdfWordLink = page.locator('main a[href="/student/pdf-word-converter"]');
    await expect(pdfWordLink.first()).toBeVisible();
  });

  test('SEO-8: Informational guide content and FAQ questions are visible to users', async ({ page }) => {
    const howToSection = page.getByRole('heading', { name: 'How to Clean Text & Remove Extra Spaces' });
    await expect(howToSection).toBeVisible();

    const step1 = page.getByRole('heading', { name: 'Paste Messy Text' });
    await expect(step1).toBeVisible();

    const step2 = page.getByRole('heading', { name: 'Select Cleaning Rules' });
    await expect(step2).toBeVisible();

    const step3 = page.getByRole('heading', { name: 'Copy or Export Result' });
    await expect(step3).toBeVisible();

    // Verify FAQ accordion items are visible
    const faqDetails = page.locator('details');
    expect(await faqDetails.count()).toBeGreaterThanOrEqual(6);
  });

  test('SEO-9: robots.txt and sitemap.xml endpoints are available and index clean-text', async ({ request }) => {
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
    expect(sitemapXml).toContain('https://bugsnip.com/student/clean-text');
    expect(sitemapXml).toContain('<urlset');
  });

  test('Tool functionality: Real-time space collapsing, tab removal, diff mode, and clear work accurately', async ({ page }) => {
    const inputArea = page.locator('#input-text');
    const outputArea = page.locator('#output-text');
    const clearBtn = page.locator('#btn-clear-all');
    const sampleBtn = page.locator('#btn-load-sample');
    const tabDiff = page.locator('#tab-view-diff');
    const tabCleaned = page.locator('#tab-view-cleaned');
    const diffWrapper = page.locator('#diff-wrapper');
    const cleanedWrapper = page.locator('#cleaned-text-wrapper');

    // 1. Clear input
    await clearBtn.click();
    await expect(inputArea).toHaveValue('');
    await expect(outputArea).toHaveValue('');

    // 2. Type text with multiple spaces and extra tabs
    await inputArea.fill('Hello    world   with \t tabs   and   spaces.');
    await page.waitForTimeout(250);

    // Verified cleaned output collapses multiple spaces and tabs
    const cleanedVal = await outputArea.inputValue();
    expect(cleanedVal).toBe('Hello world with tabs and spaces.');

    // 3. Switch to Visual Diff tab
    await tabDiff.click();
    await expect(diffWrapper).toBeVisible();
    await expect(cleanedWrapper).toBeHidden();

    // 4. Switch back to Cleaned Result tab
    await tabCleaned.click();
    await expect(cleanedWrapper).toBeVisible();
    await expect(diffWrapper).toBeHidden();

    // 5. Load Sample Text
    await sampleBtn.click();
    await page.waitForTimeout(250);
    const sampleVal = await inputArea.inputValue();
    expect(sampleVal.length).toBeGreaterThan(30);
  });
});
