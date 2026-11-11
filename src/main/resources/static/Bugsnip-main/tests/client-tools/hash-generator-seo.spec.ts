import { test, expect } from '@playwright/test';

test.describe('Hash Generator SEO & Technical Checks (/dev/hash-generator)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dev/hash-generator');
    await page.waitForLoadState('networkidle');
  });

  test('SEO-1: Meta Title and Description validity', async ({ page }) => {
    const title = await page.title();
    expect(title).toBe('Online Hash Generator (MD5, SHA-1, SHA-256, SHA-512) | Bugsnip');
    expect(title.length).toBeLessThanOrEqual(65);
    expect(title.startsWith('Online Hash Generator')).toBe(true);
    expect(title.endsWith('Bugsnip')).toBe(true);

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBeTruthy();
    expect(description).toBe('Generate MD5, SHA-1, SHA-256, SHA-512, and CRC32 hashes instantly in your browser. 100% client-side and secure — your text never leaves your device.');
    expect(description!.length).toBeGreaterThanOrEqual(135);
    expect(description!.length).toBeLessThanOrEqual(165);
  });

  test('SEO-2: Canonical URL, OpenGraph, and Twitter Meta Tags', async ({ page }) => {
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://bugsnip.com/dev/hash-generator');

    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBe('Online Hash Generator (MD5, SHA-1, SHA-256, SHA-512) | Bugsnip');

    const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
    expect(ogDesc).toBe('Generate MD5, SHA-1, SHA-256, SHA-512, and CRC32 hashes instantly in your browser. 100% client-side and secure — your text never leaves your device.');

    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute('content');
    expect(ogUrl).toBe('https://bugsnip.com/dev/hash-generator');

    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    expect(ogType).toBe('website');

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(ogImage).toBeTruthy();

    const twitterCard = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(twitterCard).toBe('summary_large_image');

    const twitterTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
    expect(twitterTitle).toBe('Online Hash Generator (MD5, SHA-1, SHA-256, SHA-512) | Bugsnip');

    const twitterDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');
    expect(twitterDesc).toBe('Generate MD5, SHA-1, SHA-256, SHA-512, and CRC32 hashes instantly in your browser. 100% client-side and secure — your text never leaves your device.');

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
    expect(webApp.name).toBe('Hash Generator');
    expect(webApp.applicationCategory).toBe('DeveloperApplication');
    expect(webApp.operatingSystem).toBe('Any');
    expect(webApp.offers.price).toBe('0');
    expect(webApp.offers.priceCurrency).toBe('USD');
    expect(webApp.url).toBe('https://bugsnip.com/dev/hash-generator');
    expect(webApp.featureList.length).toBeGreaterThanOrEqual(5);

    // 2. BreadcrumbList Schema
    const breadcrumb = schema['@graph'].find((item: any) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumb).toBeDefined();
    expect(breadcrumb.itemListElement.length).toBe(3);
    expect(breadcrumb.itemListElement[0].name).toBe('Home');
    expect(breadcrumb.itemListElement[1].name).toBe('Developer Tools');
    expect(breadcrumb.itemListElement[2].name).toBe('Hash Generator');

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
    await expect(h1s.first()).toHaveText('Online Hash Generator');

    const h2s = await page.locator('h2').allTextContents();
    expect(h2s.some(h => h.includes('How to Generate Cryptographic Hashes Online'))).toBe(true);
    expect(h2s.some(h => h.includes('Supported Hashing Algorithms & Cryptographic Specifications'))).toBe(true);
    expect(h2s.some(h => h.includes('How Cryptographic Hashes Work & Why Client-Side Security Matters'))).toBe(true);
    expect(h2s.some(h => h.includes('Related Developer Utilities'))).toBe(true);
    expect(h2s.some(h => h.includes('Frequently Asked Questions'))).toBe(true);
  });

  test('SEO-5: Breadcrumb & Contextual Internal Links', async ({ page }) => {
    const breadcrumbNav = page.locator('nav[aria-label="Breadcrumb"]');
    await expect(breadcrumbNav).toBeVisible();
    await expect(breadcrumbNav.locator('a[href="/"]')).toContainText('Home');
    await expect(breadcrumbNav.locator('a[href="/dev"]')).toContainText('Developer Tools');
    await expect(breadcrumbNav.locator('span[aria-current="page"]')).toContainText('Hash Generator');

    // Related tools internal links
    const relatedLinks = await page.locator('a[href^="/dev/"]').all();
    expect(relatedLinks.length).toBeGreaterThanOrEqual(4);

    const hrefs = await Promise.all(relatedLinks.map(l => l.getAttribute('href')));
    expect(hrefs).toContain('/dev/jwt-decoder-encoder');
    expect(hrefs).toContain('/dev/base64-encoder-decoder');
    expect(hrefs).toContain('/dev/uuid-generator');
    expect(hrefs).toContain('/dev/json-formatter');
  });

  test('SEO-6: Sitemap inclusion & Redirects', async ({ request }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('<loc>https://bugsnip.com/dev/hash-generator</loc>');

    // Redirect tests
    const securityAliasRes = await request.get('/security/hash-generator', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(securityAliasRes.status());
    expect(securityAliasRes.headers()['location']).toBe('/dev/hash-generator');

    const utilitiesAliasRes = await request.get('/utilities/hash-generator', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(utilitiesAliasRes.status());
    expect(utilitiesAliasRes.headers()['location']).toBe('/dev/hash-generator');

    const devAliasRes = await request.get('/developer/hash-generator', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(devAliasRes.status());
    expect(devAliasRes.headers()['location']).toBe('/dev/hash-generator');

    const toolsAliasRes = await request.get('/tools/hash-generator', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(toolsAliasRes.status());
    expect(toolsAliasRes.headers()['location']).toBe('/dev/hash-generator');

    const rootAliasRes = await request.get('/hash-generator', { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(rootAliasRes.status());
    expect(rootAliasRes.headers()['location']).toBe('/dev/hash-generator');
  });

  test('SEO-7: Tool Interactive Functionality & Cryptographic hashing integrity', async ({ page }) => {
    const textInput = page.locator('#hash-text-input');
    const md5Val = page.locator('#hash-md5-val');
    const sha1Val = page.locator('#hash-sha1-val');
    const sha256Val = page.locator('#hash-sha256-val');
    const sha512Val = page.locator('#hash-sha512-val');

    // 1. Standard test vector: "The quick brown fox jumps over the lazy dog"
    await textInput.fill('The quick brown fox jumps over the lazy dog');
    await textInput.dispatchEvent('input');

    await expect(md5Val).toHaveValue('9e107d9d372bb6826bd81d3542a419d6');
    await expect(sha1Val).toHaveValue('2fd4e1c67a2d28fced849ee1bb76e7391b93eb12');
    await expect(sha256Val).toHaveValue('d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592');
    await expect(sha512Val).toHaveValue('07e547d9586f6a73f73fbac0435ed76951218fb7d0c8d788a309d785436bbb642e93a252a954f23912547d1e8a3b5ed6e1bfd7097821233fa0538f3db854fee6');

    // 2. UPPERCASE toggle test
    const uppercaseToggle = page.locator('#opt-uppercase-hex');
    await uppercaseToggle.check();
    await uppercaseToggle.dispatchEvent('change');

    await expect(md5Val).toHaveValue('9E107D9D372BB6826BD81D3542A419D6');
    await expect(sha1Val).toHaveValue('2FD4E1C67A2D28FCED849EE1BB76E7391B93EB12');
    await expect(sha256Val).toHaveValue('D7A8FBB307D7809469CA9ABCB0082E4F8D5651E46D3CDB762D02D0BF37C9E592');

    // Revert uppercase toggle
    await uppercaseToggle.uncheck();
    await uppercaseToggle.dispatchEvent('change');

    // 3. HMAC Secret Key test
    const hmacSecretInput = page.locator('#hmac-secret-input');
    await hmacSecretInput.fill('secretkey123');
    await hmacSecretInput.dispatchEvent('input');

    const hmacMd5 = await md5Val.inputValue();
    const hmacSha256 = await sha256Val.inputValue();
    expect(hmacMd5).not.toBe('9e107d9d372bb6826bd81d3542a419d6');
    expect(hmacSha256).not.toBe('d7a8fbb307d7809469ca9ab4b029222c004faef3feeffd26e30f9d85c52114e1');

    // 4. Clear button test
    const clearBtn = page.locator('#hash-clear-btn');
    await clearBtn.click();
    await expect(textInput).toHaveValue('');
    await expect(md5Val).toHaveValue('');
    await expect(sha256Val).toHaveValue('');

    // 5. Sample button test
    const sampleBtn = page.locator('#hash-sample-btn');
    await sampleBtn.click();
    await expect(textInput).toHaveValue('The quick brown fox jumps over the lazy dog');
    await expect(md5Val).toHaveValue('9e107d9d372bb6826bd81d3542a419d6');
  });
});
