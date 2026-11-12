import { test, expect } from '@playwright/test';

const CATEGORIES = [
  { id: 'dev', name: 'Dev Suite', href: '/dev' },
  { id: 'student', name: 'Student Tools', href: '/student' },
  { id: 'media', name: 'Media Tools', href: '/media' },
  { id: 'ai', name: 'AI Tools', href: '/ai' },
] as const;

const OLD_DROPDOWN_TOOLS = [
  // Old Dev Suite dropdown
  { categoryPage: '/dev', href: '/dev/json-formatter', searchId: 'json-formatter' },
  { categoryPage: '/dev', href: '/dev/jwt-decoder-encoder', searchId: 'jwt-decoder' },
  { categoryPage: '/dev', href: '/dev/base64-encoder-decoder', searchId: 'base64' },
  { categoryPage: '/dev', href: '/dev/regex-tester', searchId: 'regex-tester' },
  { categoryPage: '/dev', href: '/dev/color-converter', searchId: null },
  // Old Student Tools dropdown
  { categoryPage: '/student', href: '/student/merge-split-pdf', searchId: 'pdf-merger' },
  { categoryPage: '/student', href: '/student/compress-pdf', searchId: null },
  { categoryPage: '/student', href: '/student/word-counter', searchId: 'word-counter' },
  { categoryPage: '/student', href: '/student/text-case-converter', searchId: null },
  { categoryPage: '/student', href: '/student/clean-text', searchId: null },
  // Old Media Tools dropdown
  { categoryPage: '/media', href: '/media/image-compressor', searchId: 'image-compressor' },
  { categoryPage: '/media', href: '/media/image-format-converter', searchId: null },
  { categoryPage: '/media', href: '/media/audio-trimmer', searchId: null },
  { categoryPage: '/media', href: '/media/color-picker-gradient-generator', searchId: null },
  { categoryPage: '/media', href: '/media/svg-png-converter', searchId: 'svg-png-converter' },
  // Old AI Tools dropdown (3 AI + 4 image tools moved into /media in toolsConfig)
  { categoryPage: '/ai', href: '/ai/email-signature-generator', searchId: 'email-signature-generator' },
  { categoryPage: '/ai', href: '/ai/chatbot-roi-calculator', searchId: 'chatbot-roi-calculator' },
  { categoryPage: '/ai', href: '/ai/ai-chatbot-name-generator', searchId: 'ai-chatbot-name-generator' },
  { categoryPage: '/media', href: '/media/exif-viewer', searchId: 'exif-viewer' },
  { categoryPage: '/media', href: '/media/flip-image', searchId: 'flip-image' },
  { categoryPage: '/media', href: '/media/black-white-filter', searchId: 'black-white-filter' },
  { categoryPage: '/media', href: '/media/add-border-to-image', searchId: 'add-border-to-image' },
];

test.describe('Main Site Navbar Redesign & Category/Under-Dev Pages', () => {
  test('1. Desktop navbar structure, order, right-side controls, and dark styling', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const header = page.locator('#common-site-navbar');
    await expect(header).toBeVisible();

    // Left logo
    const logoLink = header.locator('#nav-logo-link');
    await expect(logoLink).toHaveAttribute('href', '/');
    await expect(logoLink).toContainText('Bugsnip');

    // Center nav order: Home, News, Pricing, Tools (button with chevron)
    const navItems = header.locator('nav[aria-label="Main navigation"] > *');
    await expect(navItems).toHaveCount(4);
    await expect(navItems.nth(0)).toHaveText('Home');
    await expect(navItems.nth(0)).toHaveAttribute('href', '/');
    await expect(navItems.nth(1)).toHaveText('News');
    await expect(navItems.nth(1)).toHaveAttribute('href', '/news');
    await expect(navItems.nth(2)).toHaveText('Pricing');
    await expect(navItems.nth(2)).toHaveAttribute('href', '/pricing');

    const toolsTrigger = header.locator('#tools-dropdown-trigger');
    await expect(toolsTrigger).toHaveText(/Tools/);
    await expect(toolsTrigger.locator('svg')).toBeVisible();
    await expect(toolsTrigger).not.toHaveAttribute('href', /.+/);

    // Right side search + auth button
    await expect(header.locator('#nav-search-btn')).toBeVisible();
    await expect(header.locator('#nav-search-btn')).toContainText('Search utilities...');
    await expect(header.locator('#common-nav-login-btn')).toBeVisible();
    await expect(header.locator('#common-nav-login-btn')).toContainText('Log in');

    // Hamburger is hidden on desktop
    await expect(header.locator('#mobile-menu-btn')).not.toBeVisible();
  });

  test('2. Tools dropdown opens on click only (not hover), closes on re-click, outside click, Escape, and other nav item', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const trigger = page.locator('#tools-dropdown-trigger');
    const panel = page.locator('#tools-dropdown-panel');
    const mainEl = page.locator('main').first();
    const initialMainTop = (await mainEl.boundingBox())?.y ?? 0;

    // Hovering over Tools must NOT open dropdown
    await trigger.hover();
    await page.waitForTimeout(200);
    await expect(panel).not.toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Clicking Tools opens dropdown with 4 category options & zero layout shift
    await trigger.click();
    await expect(panel).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const openMainTop = (await mainEl.boundingBox())?.y ?? 0;
    expect(openMainTop).toBe(initialMainTop);

    const options = panel.locator('[data-dropdown-item]');
    await expect(options).toHaveCount(4);
    for (let i = 0; i < CATEGORIES.length; i++) {
      await expect(options.nth(i)).toContainText(CATEGORIES[i].name);
      await expect(options.nth(i)).toHaveAttribute('href', CATEGORIES[i].href);
    }

    // Clicking Tools again closes it
    await trigger.click();
    await expect(panel).not.toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Clicking outside closes it
    await trigger.click();
    await expect(panel).toBeVisible();
    await page.mouse.click(50, 400);
    await expect(panel).not.toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Clicking another navbar control (Search button) closes it
    await trigger.click();
    await expect(panel).toBeVisible();
    await page.locator('#nav-search-btn').click();
    await expect(panel).not.toBeVisible();
    await page.keyboard.press('Escape'); // close SearchModal

    // Pressing Escape closes dropdown and returns focus to trigger
    await trigger.click();
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).not.toBeVisible();
    await expect(trigger).toBeFocused();
  });

  test('3. Selecting each Tools option navigates to category page and closes dropdown', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const cat of CATEGORIES) {
      await page.goto('/');
      await page.locator('#tools-dropdown-trigger').click();
      const panel = page.locator('#tools-dropdown-panel');
      await expect(panel).toBeVisible();

      await panel.locator(`a[href="${cat.href}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${cat.href}$`));
      await expect(page.locator('#tools-dropdown-panel')).not.toBeVisible();
      await expect(page.locator('main h1')).toBeVisible();
    }
  });

  test('4. Home, News, Pricing navigate cleanly and show Under Development state with noindex & Back to Home', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // News
    await page.locator('nav[aria-label="Main navigation"] a[href="/news"]').click();
    await expect(page).toHaveURL(/\/news$/);
    await expect(page).toHaveTitle('News | Bugsnip');
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.getByRole('heading', { name: 'Under Development', level: 1 })).toBeVisible();
    await expect(page.getByText('This page is coming soon. Stay tuned!')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    await expect(page.locator('.bg-grid-hero')).toBeVisible();

    await page.getByRole('link', { name: /Back to Home/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // Pricing
    await page.locator('nav[aria-label="Main navigation"] a[href="/pricing"]').click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page).toHaveTitle('Pricing | Bugsnip');
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.getByRole('heading', { name: 'Under Development', level: 1 })).toBeVisible();
    await expect(page.getByText('This page is coming soon. Stay tuned!')).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Home/i })).toBeVisible();
  });

  test('5. Active highlighting works across Home, News, Pricing, and all Category pages', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    const nav = page.locator('nav[aria-label="Main navigation"]');

    await page.goto('/');
    await expect(nav.locator('a[href="/"]')).toHaveAttribute('data-active', 'true');
    await expect(nav.locator('a[href="/"]')).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('#tools-dropdown-trigger')).not.toHaveAttribute('data-active', 'true');

    await page.goto('/news');
    await expect(nav.locator('a[href="/news"]')).toHaveAttribute('data-active', 'true');
    await expect(nav.locator('a[href="/"]')).not.toHaveAttribute('data-active', 'true');

    await page.goto('/pricing');
    await expect(nav.locator('a[href="/pricing"]')).toHaveAttribute('data-active', 'true');
    await expect(nav.locator('a[href="/news"]')).not.toHaveAttribute('data-active', 'true');

    for (const cat of CATEGORIES) {
      await page.goto(cat.href);
      await expect(nav.locator('#tools-dropdown-trigger')).toHaveAttribute('data-active', 'true');
      await nav.locator('#tools-dropdown-trigger').click();
      const activeItem = page.locator(`#tools-dropdown-panel a[href="${cat.href}"]`);
      await expect(activeItem).toHaveAttribute('data-active', 'true');
      await expect(activeItem).toHaveAttribute('aria-current', 'page');
    }

    // Also highlights Tools + Dev Suite on nested tool route
    await page.goto('/dev/json-formatter');
    await expect(nav.locator('#tools-dropdown-trigger')).toHaveAttribute('data-active', 'true');
    await nav.locator('#tools-dropdown-trigger').click();
    await expect(page.locator('#tools-dropdown-panel a[href="/dev"]')).toHaveAttribute('data-active', 'true');
  });

  test('6. Keyboard navigation and ARIA attributes on desktop Tools dropdown', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const trigger = page.locator('#tools-dropdown-trigger');
    const panel = page.locator('#tools-dropdown-panel');
    await expect(trigger).toHaveAttribute('aria-controls', 'tools-dropdown-panel');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(panel).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // ArrowDown moves through links, ArrowUp moves back, Escape returns focus to trigger
    await page.keyboard.press('ArrowDown');
    await expect(panel.locator('a[href="/dev"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(panel.locator('a[href="/student"]')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(panel.locator('a[href="/dev"]')).toBeFocused();
    await page.keyboard.press('End');
    await expect(panel.locator('a[href="/ai"]')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(panel.locator('a[href="/dev"]')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(panel).not.toBeVisible();
    await expect(trigger).toBeFocused();

    // Space opens dropdown and Tab navigates logically through options then outside
    await page.keyboard.press('Space');
    await expect(panel).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(panel.locator('a[href="/dev"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(panel.locator('a[href="/ai"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#nav-search-btn')).toBeFocused();
    await expect(panel).not.toBeVisible();
  });

  test('7. Mobile (~390px) & tablet (~768px): hamburger, Tools accordion, touch targets >= 44px, scroll lock, outside tap & Escape', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dev');

    const menuBtn = page.locator('#mobile-menu-btn');
    const drawer = page.locator('#mobile-menu-drawer');
    const desktopNav = page.locator('nav[aria-label="Main navigation"]');

    await expect(desktopNav).not.toBeVisible();
    await expect(menuBtn).toBeVisible();
    await expect(drawer).not.toBeVisible();

    // Touch target >= 44px on hamburger button
    const btnBox = await menuBtn.boundingBox();
    expect((btnBox?.height ?? 0) >= 44).toBe(true);
    expect((btnBox?.width ?? 0) >= 44).toBe(true);

    // No horizontal overflow
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);

    // Open mobile drawer
    await menuBtn.click();
    await expect(drawer).toBeVisible();
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);

    // Check touch targets inside drawer
    const touchSelectors = [
      '#mobile-menu-drawer a[href="/"]',
      '#mobile-menu-drawer a[href="/news"]',
      '#mobile-menu-drawer a[href="/pricing"]',
      '#mobile-tools-accordion-btn',
      '#mobile-search-btn',
      '#mobile-nav-login-btn',
    ];
    for (const sel of touchSelectors) {
      const box = await page.locator(sel).boundingBox();
      expect((box?.height ?? 0) >= 44, `Expected ${sel} >= 44px tall`).toBe(true);
    }

    // Expand Tools accordion -> 4 categories shown with >= 44px height
    const accBtn = page.locator('#mobile-tools-accordion-btn');
    const accPanel = page.locator('#mobile-tools-accordion-panel');
    await expect(accPanel).not.toBeVisible();
    await accBtn.click();
    await expect(accPanel).toBeVisible();
    await expect(accBtn).toHaveAttribute('aria-expanded', 'true');

    for (const cat of CATEGORIES) {
      const link = accPanel.locator(`a[href="${cat.href}"]`);
      await expect(link).toBeVisible();
      const linkBox = await link.boundingBox();
      expect((linkBox?.height ?? 0) >= 44, `Expected ${cat.href} >= 44px tall`).toBe(true);
    }

    // Escape closes mobile drawer and unlocks body scroll
    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(menuBtn).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');

    // Re-open drawer, tap outside (backdrop), verifies closes cleanly
    await menuBtn.click();
    await expect(drawer).toBeVisible();
    await page.locator('#mobile-menu-backdrop').click({ position: { x: 195, y: 600 } });
    await expect(drawer).not.toBeVisible();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');

    // Navigating via mobile Tools accordion link navigates and leaves drawer closed
    await menuBtn.click();
    await accBtn.click();
    await accPanel.locator('a[href="/media"]').click();
    await expect(page).toHaveURL(/\/media$/);
    await expect(page.locator('#mobile-menu-drawer')).not.toBeVisible();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');

    // Tablet viewport (~768px) also collapses into hamburger cleanly with no horizontal scroll
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await expect(page.locator('nav[aria-label="Main navigation"]')).not.toBeVisible();
    await expect(page.locator('#mobile-menu-btn')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);
  });

  test('8. Search shortcut, mobile search, logged-in auth button, and separate /problems header still work', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // Logged-out: click Log in navigates to /login
    await page.goto('/');
    await expect(page.locator('#common-nav-login-btn')).toHaveAttribute('href', '/login');

    // Ctrl+K search shortcut works
    await page.keyboard.press('Control+k');
    const searchModal = page.locator('#search-modal');
    await expect(searchModal).toBeVisible();
    await page.locator('#search-modal-input').fill('json');
    await expect(searchModal.locator('.search-item[data-tool-id="json-formatter"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(searchModal).not.toBeVisible();

    // Logged-in state via mocked /api/me renders user button on desktop and mobile
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 1, name: 'Sahil Dev', email: 'sahil@bugsnip.dev' }),
      })
    );
    await page.reload();
    await expect(page.locator('#common-nav-login-btn')).not.toBeVisible();
    const userBtn = page.locator('#common-nav-user-btn');
    await expect(userBtn).toBeVisible();
    await expect(userBtn).toContainText('SD');
    await expect(page.locator('#common-nav-user-name')).toHaveText('Sahil Dev');

    // Mobile search button closes menu and opens search modal + mobile user card shows user
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#mobile-menu-btn').click();
    await expect(page.locator('#mobile-nav-login-btn')).not.toBeVisible();
    await expect(page.locator('#mobile-nav-user-card')).toBeVisible();
    await expect(page.locator('#mobile-nav-user-name')).toHaveText('Sahil Dev');
    await expect(page.locator('#mobile-nav-user-card a[href="/dashboard"]')).toBeVisible();
    await page.locator('#mobile-search-btn').click();
    await expect(page.locator('#mobile-menu-drawer')).not.toBeVisible();
    await expect(searchModal).toBeVisible();
    await page.keyboard.press('Escape');

    // /problems still keeps its own header (#bugsnip-navbar) untouched
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/problems');
    await expect(page.locator('#bugsnip-navbar')).toBeVisible();
    await expect(page.locator('#common-site-navbar')).toHaveCount(0);
  });

  test('9. Every tool previously listed in the old navbar dropdowns is reachable via its category page', async ({
    page,
  }) => {
    const byCategory = new Map<string, typeof OLD_DROPDOWN_TOOLS>();
    for (const item of OLD_DROPDOWN_TOOLS) {
      const list = byCategory.get(item.categoryPage) ?? [];
      list.push(item);
      byCategory.set(item.categoryPage, list);
    }

    for (const [categoryPage, items] of byCategory.entries()) {
      await page.goto(categoryPage);
      for (const item of items) {
        const cardLink = page.locator(`main a[href="${item.href}"]`).first();
        await expect(cardLink, `Expected ${item.href} on ${categoryPage}`).toBeVisible();
      }
    }

    // Also verify SearchModal includes all indexed search tools
    await page.goto('/');
    for (const item of OLD_DROPDOWN_TOOLS) {
      if (item.searchId) {
        await expect(
          page.locator(`#search-modal .search-item[data-tool-id="${item.searchId}"]`)
        ).toBeAttached();
      }
    }
  });
});
