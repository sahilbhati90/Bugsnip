import { test, expect } from '@playwright/test';
import { toolsConfig } from '../../src/config/tools';

test.describe('Site-Wide Tool Route Architecture & 301 Redirect Audit', () => {

  const redirectMappings = [
    // Misplaced /tools/ routes
    { from: '/tools/audio-trimmer', to: '/media/audio-trimmer' },
    { from: '/tools/video-to-gif', to: '/media/video-to-gif' },
    { from: '/tools/compress-pdf', to: '/student/compress-pdf' },
    { from: '/tools/image-compressor', to: '/media/image-compressor' },
    { from: '/tools/image-converter', to: '/media/image-format-converter' },
    { from: '/tools/pdf-to-markdown', to: '/dev/pdf-to-markdown' },
    { from: '/tools/pdf-to-word', to: '/student/pdf-word-converter' },
    { from: '/tools/svg-png-converter', to: '/media/svg-png-converter' },
    { from: '/tools/base64-encoder-decoder', to: '/dev/base64-encoder-decoder' },
    { from: '/tools/hash-generator', to: '/dev/hash-generator' },

    // Misplaced sectionless / root routes
    { from: '/case-converter', to: '/student/text-case-converter' },
    { from: '/text-case-converter', to: '/student/text-case-converter' },
    { from: '/citation-builder', to: '/student/citation-builder' },
    { from: '/clean-text', to: '/student/clean-text' },
    { from: '/word-counter', to: '/student/word-counter' },
    { from: '/json-formatter', to: '/dev/json-formatter' },
    { from: '/base64-encoder-decoder', to: '/dev/base64-encoder-decoder' },
    { from: '/base64', to: '/dev/base64-encoder-decoder' },
    { from: '/hash-generator', to: '/dev/hash-generator' },

    // Legacy SVG-PNG routes
    { from: '/dev/svg-png-converter', to: '/media/svg-png-converter' },
    { from: '/dev/svg-to-png-png-to-svg', to: '/media/svg-png-converter' },
    { from: '/media/svg-to-png-png-to-svg', to: '/media/svg-png-converter' },
  ];

  test('All legacy and misplaced routes return HTTP 301 Redirects to canonical URLs', async ({ request }) => {
    for (const mapping of redirectMappings) {
      const res = await request.get(mapping.from, { maxRedirects: 0 });
      expect(res.status(), `Route ${mapping.from} should return 301`).toBe(301);
      const location = res.headers()['location'];
      expect(location, `Route ${mapping.from} should redirect to ${mapping.to}`).toBe(mapping.to);
    }
  });

  test('All tools in toolsConfig have strictly /dev/, /student/, or /media/ routes and return 200', async ({ request }) => {
    const validSections = ['dev', 'student', 'media'];

    for (const tool of toolsConfig) {
      expect(validSections).toContain(tool.category);
      const canonicalPath = `/${tool.category}/${tool.slug}`;

      // If tool has href override, verify it strictly belongs to /dev, /student, or /media
      const targetUrl = tool.href || canonicalPath;
      const sectionMatch = targetUrl.match(/^\/(dev|student|media)\/[a-z0-9-]+$/);
      expect(sectionMatch, `Tool ${tool.id} URL ${targetUrl} must match /dev/, /student/, or /media/`).toBeTruthy();

      const res = await request.get(targetUrl);
      expect(res.status(), `Canonical route ${targetUrl} should return 200`).toBe(200);
    }
  });

  test('Sitemap.xml contains only valid sectioned URLs and zero /tools/ or sectionless URLs', async ({ request }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();

    // Verify correct media tools are present
    expect(sitemapXml).toContain('https://bugsnip.com/media/audio-trimmer');
    expect(sitemapXml).toContain('https://bugsnip.com/media/video-to-gif');
    expect(sitemapXml).toContain('https://bugsnip.com/media/svg-png-converter');
    expect(sitemapXml).toContain('https://bugsnip.com/dev/pdf-to-markdown');
    expect(sitemapXml).toContain('https://bugsnip.com/student/pdf-word-converter');
    expect(sitemapXml).toContain('https://bugsnip.com/student/compress-pdf');

    // Verify zero /tools/ routes
    expect(sitemapXml).not.toContain('https://bugsnip.com/tools/');
    expect(sitemapXml).not.toContain('<loc>https://bugsnip.com/json-formatter</loc>');
    expect(sitemapXml).not.toContain('<loc>https://bugsnip.com/word-counter</loc>');
    expect(sitemapXml).not.toContain('<loc>https://bugsnip.com/case-converter</loc>');
    expect(sitemapXml).not.toContain('<loc>https://bugsnip.com/text-case-converter</loc>');
    expect(sitemapXml).not.toContain('<loc>https://bugsnip.com/citation-builder</loc>');
    expect(sitemapXml).not.toContain('<loc>https://bugsnip.com/clean-text</loc>');
  });

  test('UI Header navigation dropdowns contain only valid canonical section links', async ({ page }) => {
    await page.goto('/');

    const allNavLinks = await page.locator('header a').evaluateAll(
      (els) => els.map((el) => el.getAttribute('href')).filter(Boolean) as string[]
    );

    // No nav link should start with /tools/
    const toolsLinks = allNavLinks.filter((href) => href.startsWith('/tools/'));
    expect(toolsLinks).toEqual([]);

    // Check specific updated links
    expect(allNavLinks).toContain('/dev/jwt-decoder-encoder');
    expect(allNavLinks).toContain('/dev/base64-encoder-decoder');
    expect(allNavLinks).toContain('/student/merge-split-pdf');
    expect(allNavLinks).toContain('/student/compress-pdf');
    expect(allNavLinks).toContain('/media/audio-trimmer');
  });

});
