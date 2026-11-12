import { test, expect } from '@playwright/test';

const USER_WITH_INITIALS = {
  id: 101,
  name: 'Sahil Bhatia',
  email: 'sahil.bhatia@bugsnip.dev',
};

const TINY_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test.describe('Navbar Circular Avatar Button & Account Dropdown', () => {
  test('1. Circular avatar shows initials on orange circle with hover accent styling and toggles dropdown menu', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(USER_WITH_INITIALS),
      })
    );

    await page.goto('/');

    const avatarBtn = page.locator('#common-nav-user-btn');
    await expect(avatarBtn).toBeVisible();
    await expect(avatarBtn).toHaveAttribute('aria-haspopup', 'menu');
    await expect(avatarBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(avatarBtn).toHaveAttribute('aria-controls', 'user-menu-dropdown');

    // Initials: first letter of first and last name ("SB")
    await expect(page.locator('#common-nav-user-initials')).toBeVisible();
    await expect(page.locator('#common-nav-user-initials')).toHaveText('SB');
    await expect(page.locator('#common-nav-user-avatar-img')).not.toBeVisible();

    // Round circle dimensions (~36-40px) & orange background
    const avatarStyles = await avatarBtn.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const cs = window.getComputedStyle(el);
      return {
        width: rect.width,
        height: rect.height,
        borderRadius: cs.borderRadius,
        backgroundColor: cs.backgroundColor,
        classes: el.className,
      };
    });
    expect(avatarStyles.width).toBeGreaterThanOrEqual(36);
    expect(avatarStyles.width).toBeLessThanOrEqual(40);
    expect(avatarStyles.height).toBe(avatarStyles.width);
    expect(avatarStyles.backgroundColor).toBe('rgb(255, 87, 34)');
    expect(avatarStyles.classes).toContain('hover:ring-');

    // Dropdown closed initially, opens on click aligned to right edge of avatar
    const dropdown = page.locator('#user-menu-dropdown');
    await expect(dropdown).not.toBeVisible();

    await avatarBtn.click();
    await expect(avatarBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(dropdown).toBeVisible();
    await expect(dropdown).toHaveAttribute('role', 'menu');

    const boxes = await page.evaluate(() => {
      const a = document.getElementById('common-nav-user-btn')!.getBoundingClientRect();
      const d = document.getElementById('user-menu-dropdown')!.getBoundingClientRect();
      return { a, d };
    });
    expect(boxes.d.top).toBeGreaterThanOrEqual(boxes.a.bottom);
    expect(Math.abs(boxes.d.right - boxes.a.right)).toBeLessThanOrEqual(2);

    // Non-clickable top user info block displays name & muted email
    await expect(page.locator('#common-nav-user-name')).toHaveText('Sahil Bhatia');
    await expect(page.locator('#common-nav-user-email')).toBeVisible();
    await expect(page.locator('#common-nav-user-email')).toHaveText('sahil.bhatia@bugsnip.dev');

    // Menu items exist in exact order with icons, role="menuitem", divider & red Logout
    const items = dropdown.locator('[role="menuitem"]');
    await expect(items).toHaveCount(4);
    await expect(items.nth(0)).toContainText('My Profile');
    await expect(items.nth(0)).toHaveAttribute('href', '/profile');
    await expect(items.nth(0).locator('svg')).toHaveCount(1);

    await expect(items.nth(1)).toContainText('Dashboard');
    await expect(items.nth(1)).toHaveAttribute('href', '/dashboard');
    await expect(items.nth(1).locator('svg')).toHaveCount(1);

    await expect(items.nth(2)).toContainText('Settings');
    await expect(items.nth(2)).toHaveAttribute('href', '/settings');
    await expect(items.nth(2).locator('svg')).toHaveCount(1);

    await expect(dropdown.locator('[role="separator"]')).toBeVisible();
    await expect(items.nth(3)).toContainText('Logout');
    await expect(items.nth(3).locator('svg')).toHaveCount(1);
    const logoutColor = await items.nth(3).evaluate((el) => window.getComputedStyle(el).color);
    expect(logoutColor).not.toBe('rgb(226, 232, 240)');

    // Clicking non-clickable identity text does not close menu
    await page.locator('#common-nav-user-name').click();
    await expect(dropdown).toBeVisible();

    // Re-click avatar toggles closed
    await avatarBtn.click();
    await expect(dropdown).not.toBeVisible();
    await expect(avatarBtn).toHaveAttribute('aria-expanded', 'false');
  });

  test('2. Renders profile picture when available and falls back to initials on image error', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...USER_WITH_INITIALS,
          avatarUrl: TINY_PNG_DATA_URI,
        }),
      })
    );

    await page.goto('/');
    await expect(page.locator('#common-nav-user-avatar-img')).toBeVisible();
    await expect(page.locator('#common-nav-user-initials')).not.toBeVisible();

    // Simulate broken external avatar image URL -> graceful fallback to initials
    await page.evaluate(() => {
      const img = document.getElementById('common-nav-user-avatar-img') as HTMLImageElement;
      img.src = 'https://invalid.example.invalid/nonexistent-avatar.png';
      img.dispatchEvent(new Event('error'));
    });
    await expect(page.locator('#common-nav-user-avatar-img')).not.toBeVisible();
    await expect(page.locator('#common-nav-user-initials')).toBeVisible();
    await expect(page.locator('#common-nav-user-initials')).toHaveText('SB');
  });

  test('3. Closes on outside click, Escape, menu selection, and supports keyboard navigation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(USER_WITH_INITIALS),
      })
    );

    await page.goto('/');
    const avatarBtn = page.locator('#common-nav-user-btn');
    const dropdown = page.locator('#user-menu-dropdown');

    // Outside click closes dropdown
    await avatarBtn.click();
    await expect(dropdown).toBeVisible();
    await page.locator('body').click({ position: { x: 20, y: 300 } });
    await expect(dropdown).not.toBeVisible();

    // Keyboard: ArrowDown opens & focuses first item, ArrowDown moves, Escape returns focus to trigger
    await avatarBtn.focus();
    await page.keyboard.press('ArrowDown');
    await expect(dropdown).toBeVisible();
    await expect(dropdown.locator('[role="menuitem"]').nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(dropdown.locator('[role="menuitem"]').nth(1)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dropdown).not.toBeVisible();
    await expect(avatarBtn).toBeFocused();

    // Clicking a menu item (Dashboard -> /dashboard) navigates and lands on placeholder heading
    await avatarBtn.click();
    await dropdown.locator('a[href="/dashboard"]').click();
    await page.waitForURL('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  test('4. Placeholder routes exist cleanly and Logout calls existing /api/auth/logout logic', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    let loggedIn = true;
    let logoutCalled = false;

    await page.route('**/api/me', (route) => {
      if (loggedIn) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(USER_WITH_INITIALS),
        });
      }
      return route.fulfill({ status: 401, body: '' });
    });

    await page.route('**/api/auth/logout', (route) => {
      logoutCalled = true;
      loggedIn = false;
      return route.fulfill({ status: 204, body: '' });
    });

    // Dashboard placeholder exists with site layout & heading
    const dashRes = await page.goto('/dashboard');
    expect(dashRes?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    // Protected routes (/profile, /settings) do not 404 (SSR protects them via /login redirect when no server cookie)
    await page.goto('/profile');
    expect(page.url()).toContain('/login');
    await page.goto('/settings');
    expect(page.url()).toContain('/login');

    // Return to / and trigger Logout via avatar dropdown
    await page.goto('/');
    await page.locator('#common-nav-user-btn').click();
    await page.locator('#common-nav-logout-btn').click();
    await page.waitForURL(/\/login/);
    expect(logoutCalled).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('bugsnip_auth_hint'))).toBeNull();
  });

  test('5. Mobile viewport (390px): avatar dropdown stays inside viewport without overflowing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(USER_WITH_INITIALS),
      })
    );

    await page.goto('/');
    const avatarBtn = page.locator('#common-nav-user-btn');
    const dropdown = page.locator('#user-menu-dropdown');

    await expect(avatarBtn).toBeVisible();
    await avatarBtn.click();
    await expect(dropdown).toBeVisible();

    const rect = await dropdown.boundingBox();
    expect(rect).toBeTruthy();
    expect(rect!.x).toBeGreaterThanOrEqual(8);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(382);
  });

  test('6. Search box & avatar/login sit together (~12px gap, right-aligned, vertically balanced, responsive collapse)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(USER_WITH_INITIALS),
      })
    );

    await page.goto('/');
    await expect(page.locator('#common-nav-user-btn')).toBeVisible();

    // Logged-in desktop: search box and circular avatar share #common-nav-right-group with ~12px gap, balanced 36px height
    const authedLayout = await page.evaluate(() => {
      const container = document.querySelector('#common-site-navbar > div')!;
      const cs = getComputedStyle(container);
      const containerInnerRight = container.getBoundingClientRect().right - parseFloat(cs.paddingRight);
      const group = document.getElementById('common-nav-right-group')!;
      const groupCs = getComputedStyle(group);
      const search = document.getElementById('nav-search-btn')!.getBoundingClientRect();
      const avatar = document.getElementById('common-nav-user-btn')!.getBoundingClientRect();
      const nav = document.querySelector('nav[aria-label="Main navigation"]')!.getBoundingClientRect();
      return {
        groupDisplay: groupCs.display,
        groupGap: groupCs.columnGap || groupCs.gap,
        searchHeight: search.height,
        avatarHeight: avatar.height,
        gapSearchToAvatar: avatar.x - search.right,
        centerDiffY: Math.abs((search.y + search.height / 2) - (avatar.y + avatar.height / 2)),
        rightEdgeDiff: Math.abs(containerInnerRight - avatar.right),
        navCenterDiff: Math.abs((nav.x + nav.width / 2) - window.innerWidth / 2),
      };
    });

    expect(authedLayout.groupDisplay).toBe('flex');
    expect(authedLayout.searchHeight).toBeGreaterThanOrEqual(36);
    expect(authedLayout.searchHeight).toBeLessThanOrEqual(40);
    expect(authedLayout.avatarHeight).toBe(authedLayout.searchHeight);
    expect(Math.abs(authedLayout.gapSearchToAvatar - 12)).toBeLessThanOrEqual(1);
    expect(authedLayout.centerDiffY).toBeLessThanOrEqual(1);
    expect(authedLayout.rightEdgeDiff).toBeLessThanOrEqual(1);
    expect(authedLayout.navCenterDiff).toBeLessThanOrEqual(1);

    // Logged-out desktop: search box sits ~12px to the left of Log in button, aligned to right edge
    await page.unrouteAll();
    await page.route('**/api/me', (route) => route.fulfill({ status: 401, body: '' }));
    await page.evaluate(() => localStorage.removeItem('bugsnip_auth_hint'));
    await page.reload();
    await expect(page.locator('#common-nav-login-btn')).toBeVisible();

    const outLayout = await page.evaluate(() => {
      const container = document.querySelector('#common-site-navbar > div')!;
      const cs = getComputedStyle(container);
      const containerInnerRight = container.getBoundingClientRect().right - parseFloat(cs.paddingRight);
      const search = document.getElementById('nav-search-btn')!.getBoundingClientRect();
      const login = document.getElementById('common-nav-login-btn')!.getBoundingClientRect();
      return {
        searchHeight: search.height,
        loginHeight: login.height,
        gapSearchToLogin: login.x - search.right,
        centerDiffY: Math.abs((search.y + search.height / 2) - (login.y + login.height / 2)),
        rightEdgeDiff: Math.abs(containerInnerRight - login.right),
      };
    });

    expect(outLayout.loginHeight).toBe(outLayout.searchHeight);
    expect(Math.abs(outLayout.gapSearchToLogin - 12)).toBeLessThanOrEqual(1);
    expect(outLayout.centerDiffY).toBeLessThanOrEqual(1);
    expect(outLayout.rightEdgeDiff).toBeLessThanOrEqual(1);

    // Responsive 390px: search collapses to 36x36 icon button without overlap or horizontal overflow and still opens modal
    await page.unrouteAll();
    await page.route('**/api/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(USER_WITH_INITIALS),
      })
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(page.locator('#common-nav-user-btn')).toBeVisible();
    await expect(page.locator('#nav-search-btn')).toBeVisible();

    const mobileLayout = await page.evaluate(() => {
      const logo = document.getElementById('nav-logo-link')!.getBoundingClientRect();
      const search = document.getElementById('nav-search-btn')!.getBoundingClientRect();
      const avatar = document.getElementById('common-nav-user-btn')!.getBoundingClientRect();
      const menu = document.getElementById('mobile-menu-btn')!.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        searchW: search.width,
        searchH: search.height,
        logoToSearchGap: search.x - logo.right,
        searchToAvatarGap: avatar.x - search.right,
        avatarToMenuGap: menu.x - avatar.right,
      };
    });

    expect(mobileLayout.overflow).toBe(false);
    expect(mobileLayout.searchW).toBe(36);
    expect(mobileLayout.searchH).toBe(36);
    expect(mobileLayout.logoToSearchGap).toBeGreaterThan(20);
    expect(Math.abs(mobileLayout.searchToAvatarGap - 12)).toBeLessThanOrEqual(1);
    expect(Math.abs(mobileLayout.avatarToMenuGap - 12)).toBeLessThanOrEqual(1);

    await page.locator('#nav-search-btn').click();
    await expect(page.locator('#search-modal')).toBeVisible();
  });
});

