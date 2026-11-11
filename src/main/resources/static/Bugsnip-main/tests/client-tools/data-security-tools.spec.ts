import { test, expect } from '@playwright/test';

test.describe('Client Tools: Data Security Suite', () => {
  test.describe('1. Base64 Encoder / Decoder (/dev/base64-encoder-decoder)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/base64-encoder-decoder');
      await page.waitForLoadState('networkidle');
    });

    test('TC-B64-1: Encode plain text & Unicode to Base64', async ({ page }) => {
      const encodeInput = page.locator('#encode-text-input');
      const encodeOutput = page.locator('#encode-output-text');

      await encodeInput.fill('Hello World! 🚀');
      await expect(encodeOutput).not.toBeEmpty();
      const b64 = await encodeOutput.inputValue();
      expect(b64).toContain('SGVsbG8gV29ybGQh');
    });

    test('TC-B64-2: Decode Base64 string to original text', async ({ page }) => {
      const decodeTab = page.locator('#tab-decode-btn');
      await decodeTab.click();

      const decodeInput = page.locator('#decode-text-input');
      const decodeOutput = page.locator('#decode-output-text');

      await decodeInput.fill('SGVsbG8gV29ybGQh');
      await expect(decodeOutput).toHaveValue('Hello World!');
    });

    test('TC-B64-3: Malformed Base64 string -> displays error alert banner', async ({ page }) => {
      const decodeTab = page.locator('#tab-decode-btn');
      await decodeTab.click();

      const decodeInput = page.locator('#decode-text-input');
      const errorBanner = page.locator('#decode-error-banner');

      await decodeInput.fill('???invalid_base64_string!!!');
      await expect(errorBanner).toBeVisible();
    });

    test('TC-B64-4: Empty input -> clears output without error', async ({ page }) => {
      const encodeInput = page.locator('#encode-text-input');
      const encodeOutput = page.locator('#encode-output-text');

      await encodeInput.fill('');
      await expect(encodeOutput).toHaveValue('');
    });
  });

  test.describe('2. JWT Token Decoder (/dev/jwt-decoder-encoder)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/jwt-decoder-encoder');
      await page.waitForLoadState('networkidle');
    });

    test('TC-JWT-1: Decode active JWT token sample -> parses header and payload claims', async ({ page }) => {
      const sampleBtn = page.locator('#sample-active-jwt-btn');
      await sampleBtn.click();

      const headerJson = page.locator('#jwt-header-json');
      const payloadJson = page.locator('#jwt-payload-json');
      const statusBadge = page.locator('#jwt-status-badge');

      await expect(headerJson).toContainText('"alg"');
      await expect(payloadJson).toContainText('"sub"');
      await expect(statusBadge).toContainText('ACTIVE TOKEN');
    });

    test('TC-JWT-2: Decode expired JWT token sample -> flags expired status', async ({ page }) => {
      const expiredBtn = page.locator('#sample-expired-jwt-btn');
      await expiredBtn.click();

      const statusBadge = page.locator('#jwt-status-badge');
      await expect(statusBadge).toContainText('EXPIRED TOKEN');
    });

    test('TC-JWT-3: Malformed JWT token input -> displays invalid format badge', async ({ page }) => {
      const tokenInput = page.locator('#jwt-input-token');
      const statusBadge = page.locator('#jwt-status-badge');

      await tokenInput.fill('invalid.jwt.token.with.too.many.parts');
      await expect(statusBadge).toContainText('INVALID JWT FORMAT');
    });

    test('TC-JWT-4: Empty input -> resets badge to NO INPUT', async ({ page }) => {
      const tokenInput = page.locator('#jwt-input-token');
      const statusBadge = page.locator('#jwt-status-badge');

      await tokenInput.fill('');
      await expect(statusBadge).toContainText('NO INPUT');
    });
  });

  test.describe('3. Hash Generator (/dev/hash-generator)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/hash-generator');
      await page.waitForLoadState('networkidle');
    });

    test('TC-HG-1: Text input -> generates MD5, SHA-1, SHA-256, and SHA-512 hashes simultaneously', async ({ page }) => {
      const textInput = page.locator('#hash-text-input');
      const md5Val = page.locator('#hash-md5-val');
      const sha256Val = page.locator('#hash-sha256-val');

      await textInput.fill('bugsnip');

      await expect(md5Val).toHaveValue(/^[0-9a-f]{32}$/i);
      await expect(sha256Val).toHaveValue(/^[0-9a-f]{64}$/i);
    });

    test('TC-HG-2: HMAC Secret Key input -> calculates keyed message digests', async ({ page }) => {
      const textInput = page.locator('#hash-text-input');
      const secretInput = page.locator('#hmac-secret-input');
      const hmacPill = page.locator('#hmac-status-pill');

      await textInput.fill('authenticated_payload');
      await secretInput.fill('secret_key_123');

      await expect(hmacPill).toContainText('HMAC Keyed');
    });

    test('TC-HG-3: UPPERCASE Hex toggle -> converts hash strings to uppercase', async ({ page }) => {
      const textInput = page.locator('#hash-text-input');
      const uppercaseCb = page.locator('#opt-uppercase-hex');
      const md5Val = page.locator('#hash-md5-val');

      await textInput.fill('test');
      await uppercaseCb.check();

      const val = await md5Val.inputValue();
      expect(val).toBe(val.toUpperCase());
    });

    test('TC-HG-4: Empty input -> clears hash fields', async ({ page }) => {
      const textInput = page.locator('#hash-text-input');
      const md5Val = page.locator('#hash-md5-val');

      await textInput.fill('');
      await expect(md5Val).toHaveValue('');
    });
  });

  test.describe('4. UUID & Random API Key Generator (/dev/uuid-generator)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dev/uuid-generator');
      await page.waitForLoadState('networkidle');
    });

    test('TC-UUID-1: Default UUID v4 generation -> renders valid RFC4122 v4 UUIDs', async ({ page }) => {
      const itemsContainer = page.locator('#uuid-items-container');
      await expect(itemsContainer).toBeVisible();

      const firstItem = itemsContainer.locator('span[class*="FF5722"]').first();
      await expect(firstItem).toBeVisible();
      const val = await firstItem.textContent();
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(val).toMatch(uuidRegex);
    });

    test('TC-UUID-2: Custom Prefix & Alphanumeric API Key Mode', async ({ page }) => {
      const apiModeBtn = page.locator('button[data-mode="api_key_alphanumeric"]');
      if (await apiModeBtn.isVisible()) {
        await apiModeBtn.click();
      }

      const prefixInput = page.locator('#uuid-prefix-input');
      await prefixInput.fill('pk_live_');
      await prefixInput.dispatchEvent('input');

      const itemsContainer = page.locator('#uuid-items-container');
      const firstItem = itemsContainer.locator('span[class*="FF5722"]').first();
      await expect(firstItem).toBeVisible();
      const val = await firstItem.textContent();
      expect(val).toMatch(/^pk_live_/);
    });

    test('TC-UUID-3: Regenerate button produces fresh set of random items', async ({ page }) => {
      const itemsContainer = page.locator('#uuid-items-container');
      const firstItem = itemsContainer.locator('span[class*="FF5722"]').first();
      const initialVal = await firstItem.textContent();

      const regenBtn = page.locator('#uuid-regenerate-btn');
      await regenBtn.click();

      const newVal = await firstItem.textContent();
      expect(newVal).not.toBe(initialVal);
    });
  });
});
