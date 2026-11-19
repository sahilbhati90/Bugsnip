import { test, expect } from '@playwright/test';

test.describe('SEO & Metadata Audit: PDF to Word & DOCX Converter (/student/pdf-word-converter)', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto('/student/pdf-word-converter');
    expect(response?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Title tag contains primary keyword near start, is under ~60 characters, and ends with Bugsnip', async ({ page }) => {
    await expect(page).toHaveTitle(/Bugsnip/i);
    const title = await page.title();
    
    // Primary keyword near start
    expect(title.toLowerCase()).toMatch(/^pdf to word/);
    
    // Length under ~60 characters
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.length).toBeGreaterThanOrEqual(30);
    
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
    expect(lower).toContain('pdf to word');
    expect(lower).toContain('docx');
    expect(lower).toContain('editable');
    expect(lower).toContain('zero server upload');
  });

  test('SEO-3: Canonical URL tag points to clean primary page URL', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/student/pdf-word-converter');
  });

  test('SEO-4: OpenGraph and Twitter Card social meta tags are present and accurately populated', async ({ page }) => {
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');

    expect(ogTitle).toContain('PDF to Word');
    expect(ogDesc).toContain('PDF');
    expect(ogType).toBe('website');
    expect(ogUrl).toBe('https://bugsnip.com/student/pdf-word-converter');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');

    expect(twitterCard).toBe('summary_large_image');
    expect(twitterTitle).toContain('PDF to Word');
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
    expect(webApp.name).toContain('PDF to Word');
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
    expect(breadcrumb.itemListElement[2].name).toBe('PDF to Word & DOCX Converter');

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
    expect(h1Text?.trim()).toContain('PDF to Word & DOCX Converter Online');

    const h2Count = await page.locator('h2').count();
    expect(h2Count).toBeGreaterThanOrEqual(4);

    // Verify key sections are h2
    const h2Texts = await page.locator('h2').allTextContents();
    const joinedH2 = h2Texts.join(' ');
    expect(joinedH2).toContain('How to Convert PDF to Word (.docx) Online');
    expect(joinedH2).toContain('Why Convert PDF to Word Documents?');
    expect(joinedH2).toContain('Understanding PDF to DOCX Conversion Fidelity & Limitations');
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
    const compressPdfLink = page.locator('main a[href="/student/compress-pdf"]');
    await expect(compressPdfLink.first()).toBeVisible();

    const mergeSplitPdfLink = page.locator('main a[href="/student/merge-split-pdf"]');
    await expect(mergeSplitPdfLink.first()).toBeVisible();

    const wordCounterLink = page.locator('main a[href="/student/word-counter"]');
    await expect(wordCounterLink.first()).toBeVisible();
  });

  test('SEO-8: Informational guide content and FAQ questions are visible to users', async ({ page }) => {
    const howToSection = page.getByRole('heading', { name: 'How to Convert PDF to Word (.docx) Online' });
    await expect(howToSection).toBeVisible();

    const step1 = page.getByRole('heading', { name: 'Upload or Select Your PDF' });
    await expect(step1).toBeVisible();

    const step2 = page.getByRole('heading', { name: 'Review & Edit in Sandbox' });
    await expect(step2).toBeVisible();

    const step3 = page.getByRole('heading', { name: 'Download as Word (.docx)' });
    await expect(step3).toBeVisible();

    // Verify FAQ accordion items are visible
    const faqDetails = page.locator('details');
    expect(await faqDetails.count()).toBeGreaterThanOrEqual(6);
  });

  test('SEO-9: robots.txt and sitemap.xml endpoints are available and index pdf-word-converter', async ({ request }) => {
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
    expect(sitemapXml).toContain('https://bugsnip.com/student/pdf-word-converter');
    expect(sitemapXml).toContain('<urlset');
  });

  test('Tool functionality: Tab switching and UI controls remain fully functional', async ({ page }) => {
    const tabPdf2Word = page.locator('#tab-btn-pdf2word');
    const tabWord2Pdf = page.locator('#tab-btn-word2pdf');
    const panelPdf2Word = page.locator('#panel-pdf2word');
    const panelWord2Pdf = page.locator('#panel-word2pdf');

    // Initially PDF to Word is active
    await expect(panelPdf2Word).toBeVisible();
    await expect(panelWord2Pdf).toBeHidden();

    // Switch to Word to PDF
    await tabWord2Pdf.click();
    await expect(panelWord2Pdf).toBeVisible();
    await expect(panelPdf2Word).toBeHidden();

    // Switch back to PDF to Word
    await tabPdf2Word.click();
    await expect(panelPdf2Word).toBeVisible();
    await expect(panelWord2Pdf).toBeHidden();
  });
});
