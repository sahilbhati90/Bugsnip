import { test, expect } from '@playwright/test';

test.describe('SEO & Metadata Audit: Lorem Ipsum & Synthetic Dummy Data Generator (/dev/lorem-ipsum-generator)', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const response = await page.goto('/dev/lorem-ipsum-generator');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Title tag contains primary keyword near start, is under ~60 characters, and ends with Bugsnip', async ({ page }) => {
    const title = await page.title();
    
    // Primary keyword near start
    expect(title.toLowerCase()).toMatch(/^(lorem ipsum|dummy data)/);
    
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
    expect(lower).toContain('lorem ipsum');
    expect(lower).toContain('dummy data');
    expect(lower).toContain('private');
  });

  test('SEO-3: Canonical URL tag points to clean primary page URL', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/dev/lorem-ipsum-generator');
  });

  test('SEO-4: OpenGraph and Twitter Card social meta tags are present and accurately populated', async ({ page }) => {
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');

    expect(ogTitle).toContain('Lorem Ipsum');
    expect(ogDesc).toContain('dummy data');
    expect(ogType).toBe('website');
    expect(ogUrl).toBe('https://bugsnip.com/dev/lorem-ipsum-generator');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');

    expect(twitterCard).toBe('summary_large_image');
    expect(twitterTitle).toContain('Lorem Ipsum');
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
    expect(webApp.name).toContain('Lorem Ipsum');
    expect(webApp.applicationCategory).toBe('DeveloperApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers).toEqual(expect.objectContaining({ price: '0', priceCurrency: 'USD' }));
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(4);

    // 2. BreadcrumbList Schema
    const breadcrumb = parsedGraph.find((item) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeTruthy();
    expect(breadcrumb.itemListElement).toHaveLength(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Developer Utilities');
    expect(breadcrumb.itemListElement[2].name).toBe('Lorem Ipsum & Synthetic Dummy Data Generator');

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
    expect(h1Text?.trim()).toContain('Lorem Ipsum & Dummy Data Generator Online');

    const h2Count = await page.locator('h2').count();
    expect(h2Count).toBeGreaterThanOrEqual(4);

    // Verify key sections are h2
    const h2Texts = await page.locator('h2').allTextContents();
    const joinedH2 = h2Texts.join(' ');
    expect(joinedH2).toContain('How to Generate Lorem Ipsum & Synthetic Dummy Data');
    expect(joinedH2).toContain('Supported Text Modes & Synthetic Data Types');
    expect(joinedH2).toContain("Why Use Bugsnip's Client-Side Generator?");
    expect(joinedH2).toContain('Related Developer & Text Utilities');
    expect(joinedH2).toContain('Frequently Asked Questions');
  });

  test('SEO-7: Visible breadcrumb and contextual internal links to related tools exist and are valid', async ({ page }) => {
    // Breadcrumb navigation
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/dev"]')).toBeVisible();

    // Internal links to related tools within main content area
    const jsonFormatterLink = page.locator('main a[href="/dev/json-formatter"]');
    await expect(jsonFormatterLink.first()).toBeVisible();

    const uuidLink = page.locator('main a[href="/dev/uuid-generator"]');
    await expect(uuidLink.first()).toBeVisible();

    const wordCounterLink = page.locator('main a[href="/student/word-counter"]');
    await expect(wordCounterLink.first()).toBeVisible();

    const caseConverterLink = page.locator('main a[href="/student/text-case-converter"]');
    await expect(caseConverterLink.first()).toBeVisible();
  });

  test('SEO-8: Informational guide content and FAQ questions are visible to users', async ({ page }) => {
    const howToSection = page.getByRole('heading', { name: 'How to Generate Lorem Ipsum & Synthetic Dummy Data' });
    await expect(howToSection).toBeVisible();

    const step1 = page.getByRole('heading', { name: 'Choose Generator Mode' });
    await expect(step1).toBeVisible();

    const step2 = page.getByRole('heading', { name: 'Configure Fields & Formats' });
    await expect(step2).toBeVisible();

    const step3 = page.getByRole('heading', { name: 'Copy or Export Output' });
    await expect(step3).toBeVisible();

    // Verify FAQ accordion items are visible
    const faqDetails = page.locator('details');
    expect(await faqDetails.count()).toBeGreaterThanOrEqual(6);
  });

  test('SEO-9: robots.txt and sitemap.xml endpoints are available and index lorem-ipsum-generator', async ({ request }) => {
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
    expect(sitemapXml).toContain('https://bugsnip.com/dev/lorem-ipsum-generator');
    expect(sitemapXml).toContain('<urlset');
  });

  test('Tool functionality: Tab switching, Lorem Ipsum modes, HTML wrapping, and JSON/CSV Dummy Data generation work accurately', async ({ page }) => {
    const tabLorem = page.locator('#tab-btn-lorem');
    const tabDummy = page.locator('#tab-btn-dummy');
    const outputArea = page.locator('#output-textarea');
    const btnRegenerate = page.locator('#btn-regenerate');
    const btnCopy = page.locator('#btn-copy');
    const loremCountInput = page.locator('#lorem-count-input');
    const loremHtmlCheckbox = page.locator('#lorem-html-tags');

    // 1. Initial state (Lorem Ipsum)
    await expect(outputArea).not.toHaveValue('');
    const initialLorem = await outputArea.inputValue();
    expect(initialLorem).toContain('Lorem ipsum dolor sit amet');

    // 2. Toggle HTML Tags in Lorem Ipsum
    await loremHtmlCheckbox.check();
    await page.waitForTimeout(200);
    const htmlLorem = await outputArea.inputValue();
    expect(htmlLorem).toContain('<p>Lorem ipsum');
    expect(htmlLorem).toContain('</p>');

    // 3. Switch to Words mode
    await page.locator('input[name="lorem-unit"][value="words"]').check({ force: true });
    await loremCountInput.fill('20');
    await page.waitForTimeout(200);
    const wordsLorem = await outputArea.inputValue();
    const wordList = wordsLorem.trim().split(/\s+/);
    expect(wordList.length).toBe(20);

    // 4. Switch to Dummy Data Tab
    await tabDummy.click();
    await page.waitForTimeout(200);
    const dummyOutput = await outputArea.inputValue();
    
    // Default format is JSON
    expect(dummyOutput.startsWith('[')).toBe(true);
    const parsedJson = JSON.parse(dummyOutput);
    expect(Array.isArray(parsedJson)).toBe(true);
    expect(parsedJson.length).toBeGreaterThanOrEqual(1);
    expect(parsedJson[0]).toHaveProperty('Full Name');
    expect(parsedJson[0]).toHaveProperty('Email');

    // 5. Switch to CSV format
    const formatSelect = page.locator('#dummy-output-format');
    await formatSelect.selectOption('csv');
    await page.waitForTimeout(200);
    const csvOutput = await outputArea.inputValue();
    expect(csvOutput).toContain('Full Name,Email,Phone');

    // 6. Test Copy Button
    await btnCopy.click();
    await expect(page.locator('#copy-btn-text')).toHaveText('Copied!');
  });
});
