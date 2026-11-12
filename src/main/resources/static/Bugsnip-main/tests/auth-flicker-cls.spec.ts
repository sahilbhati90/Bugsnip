import { test, expect, type Page } from '@playwright/test';

const MOCK_USER = {
  id: 42,
  name: 'Sahil Dev',
  email: 'sahil@bugsnip.dev',
};

const NAV_PAGES_MAIN = ['/', '/news', '/pricing', '/dev', '/dev/json-formatter'];

async function installFrameAndClsProbe(page: Page) {
  await page.addInitScript(() => {
    const win = window as unknown as {
      __authProbe?: {
        sawVisibleLogin: boolean;
        sawVisibleUser: boolean;
        sawVisibleSkeleton: boolean;
        sawFallbackUserText: boolean;
        headerShiftCount: number;
        headerMaxShiftValue: number;
        rafFrames: number;
        events: string[];
      };
    };

    const state = {
      sawVisibleLogin: false,
      sawVisibleUser: false,
      sawVisibleSkeleton: false,
      sawFallbackUserText: false,
      headerShiftCount: 0,
      headerMaxShiftValue: 0,
      rafFrames: 0,
      events: [] as string[],
    };
    win.__authProbe = state;

    function isVisible(el: Element | null): boolean {
      if (!el || !(el instanceof HTMLElement)) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function sampleDom(source: string) {
      const loginEls = [
        document.getElementById('common-nav-login-btn'),
        document.getElementById('navbar-guest'),
        ...Array.from(document.querySelectorAll('header a')).filter((a) =>
          /^(Log in|Sign up)$/i.test(a.textContent?.trim() || '')
        ),
      ];
      for (const el of loginEls) {
        if (isVisible(el)) {
          if (!state.sawVisibleLogin) {
            state.events.push(`login-visible@${source}:${document.documentElement.dataset.auth}`);
          }
          state.sawVisibleLogin = true;
        }
      }

      const userEls = [
        document.getElementById('common-nav-user-btn'),
        document.getElementById('navbar-user'),
        document.getElementById('workspace-user-avatar'),
      ];
      for (const el of userEls) {
        if (isVisible(el)) {
          if (!state.sawVisibleUser) {
            state.events.push(`user-visible@${source}:${document.documentElement.dataset.auth}`);
          }
          state.sawVisibleUser = true;
        }
      }

      const commonName = document.getElementById('common-nav-user-name');
      if (commonName && isVisible(document.getElementById('common-nav-user-btn'))) {
        if (commonName.textContent?.trim() === 'User') {
          state.sawFallbackUserText = true;
          state.events.push(`fallback-user-text@${source}`);
        }
      }

      const probName = document.getElementById('navbar-user-name');
      if (probName && isVisible(document.getElementById('navbar-user'))) {
        if (probName.textContent?.trim() === 'User') {
          state.sawFallbackUserText = true;
          state.events.push(`fallback-prob-name@${source}`);
        }
      }

      const skelEls = [
        document.getElementById('common-nav-auth-skeleton'),
        document.getElementById('navbar-skeleton'),
        document.getElementById('workspace-auth-skeleton'),
      ];
      for (const el of skelEls) {
        if (isVisible(el)) {
          if (!state.sawVisibleSkeleton) {
            state.events.push(`skeleton-visible@${source}:${document.documentElement.dataset.auth}`);
          }
          state.sawVisibleSkeleton = true;
        }
      }
    }

    try {
      const mo = new MutationObserver(() => sampleDom('mo'));
      mo.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-auth', 'class', 'style'],
      });
    } catch {}

    function rafLoop() {
      sampleDom('raf');
      state.rafFrames += 1;
      if (state.rafFrames < 45) {
        requestAnimationFrame(rafLoop);
      }
    }
    requestAnimationFrame(rafLoop);

    try {
      const po = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as any[]) {
          if (entry.hadRecentInput) continue;
          const sources = entry.sources || [];
          const touchesHeader = sources.some((src: any) => {
            const node = src?.node as Node | undefined;
            if (!node) return false;
            const el = node instanceof Element ? node : node.parentElement;
            return Boolean(el?.closest('header'));
          });
          if (touchesHeader) {
            state.headerShiftCount += 1;
            state.headerMaxShiftValue += entry.value || 0;
          }
        }
      });
      po.observe({ type: 'layout-shift', buffered: true } as any);
    } catch {}
  });
}

async function readProbe(page: Page) {
  return page.evaluate(() => (window as any).__authProbe);
}

test.describe('Navbar Auth Flicker, 3-State Lifecycle & Zero CLS', () => {
  test('1. Logged in via login flow: zero Log in flash across 7 pages, zero CLS, center nav anchored, hint has no PII', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    let loggedIn = false;

    await page.route('**/api/auth/login', async (route) => {
      loggedIn = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      });
    });

    // Delay /api/me intentionally to exaggerate any potential pre-resolution flash
    await page.route('**/api/me', async (route) => {
      await new Promise((r) => setTimeout(r, 120));
      if (loggedIn) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_USER),
        });
      } else {
        await route.fulfill({ status: 401, body: '' });
      }
    });

    await page.goto('/login');
    await page.locator('#login-email').fill(MOCK_USER.email);
    await page.locator('#login-password').fill('SuperSecret123!');
    await page.locator('#login-submit-btn').click();
    await page.waitForURL(/\/problems/);

    // Hint must exist cleanly with ONLY non-sensitive name and initial (no email/token/@)
    const rawHint = await page.evaluate(() => localStorage.getItem('bugsnip_auth_hint'));
    expect(rawHint).toBeTruthy();
    expect(rawHint).not.toContain('@');
    expect(rawHint).not.toContain('bugsnip.dev');
    expect(JSON.parse(rawHint!)).toEqual({ name: 'Sahil Dev', initial: 'S' });

    await installFrameAndClsProbe(page);

    for (const url of [...NAV_PAGES_MAIN, '/problems', '/problems/two-sum']) {
      await page.goto(url);
      await page.waitForTimeout(220);

      const probe = await readProbe(page);
      expect(probe.sawVisibleLogin, `Log in flashed on ${url}: ${JSON.stringify(probe.events)}`).toBe(false);
      expect(probe.sawFallbackUserText, `Placeholder "User" flashed on ${url}`).toBe(false);
      expect(probe.sawVisibleUser, `User UI never visible on ${url}`).toBe(true);
      expect(probe.headerShiftCount, `Header shifted on ${url}`).toBe(0);
    }

    // Center nav stays pixel-anchored while logged in vs Search spacing
    await page.goto('/');
    const centerBoxBefore = await page.locator('nav[aria-label="Main navigation"]').boundingBox();
    const searchBoxBefore = await page.locator('#nav-search-btn').boundingBox();
    await page.waitForTimeout(200);
    const centerBoxAfter = await page.locator('nav[aria-label="Main navigation"]').boundingBox();
    const searchBoxAfter = await page.locator('#nav-search-btn').boundingBox();
    expect(centerBoxAfter?.x).toBe(centerBoxBefore?.x);
    expect(searchBoxAfter?.x).toBe(searchBoxBefore?.x);
  });

  test('2. Logged out across pages: skeleton and profile badge never appear, Log in shows from first paint', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.route('**/api/me', async (route) => {
      await new Promise((r) => setTimeout(r, 120));
      await route.fulfill({ status: 401, body: '' });
    });

    await installFrameAndClsProbe(page);

    for (const url of [...NAV_PAGES_MAIN, '/problems', '/problems/two-sum']) {
      await page.goto(url);
      await page.waitForTimeout(200);

      const probe = await readProbe(page);
      expect(probe.sawVisibleSkeleton, `Skeleton flashed logged-out on ${url}: ${JSON.stringify(probe.events)}`).toBe(false);
      expect(probe.sawVisibleUser, `User UI flashed logged-out on ${url}: ${JSON.stringify(probe.events)}`).toBe(false);
      expect(probe.sawVisibleLogin, `Log in missing on ${url}`).toBe(true);
      expect(probe.headerShiftCount, `Header shifted logged-out on ${url}`).toBe(0);
    }
  });

  test('3. Hard reload & CLS=0: center nav anchored at exact same X when logged in and logged out', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    let isAuthed = true;

    await page.route('**/api/me', async (route) => {
      await new Promise((r) => setTimeout(r, 150));
      if (isAuthed) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_USER),
        });
      } else {
        await route.fulfill({ status: 401, body: '' });
      }
    });

    await page.goto('/');
    await expect(page.locator('#common-nav-user-btn')).toBeVisible();

    await installFrameAndClsProbe(page);

    // Reload (bypassing HTTP cache like hard refresh) while logged in
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(220);
    const inProbe = await readProbe(page);
    expect(inProbe.sawVisibleLogin).toBe(false);
    expect(inProbe.sawVisibleUser).toBe(true);
    expect(inProbe.headerShiftCount).toBe(0);
    const inCenterX = (await page.locator('nav[aria-label="Main navigation"]').boundingBox())?.x;
    const inUserBox = await page.locator('#common-nav-user-btn').boundingBox();
    const inSearchBox = await page.locator('#nav-search-btn').boundingBox();
    expect(inUserBox && inSearchBox).toBeTruthy();
    expect(Math.abs(inUserBox!.x - (inSearchBox!.x + inSearchBox!.width) - 12)).toBeLessThanOrEqual(1);

    // Now switch to logged out and clear hint -> reload
    isAuthed = false;
    await page.evaluate(() => localStorage.removeItem('bugsnip_auth_hint'));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(220);
    const outProbe = await readProbe(page);
    expect(outProbe.sawVisibleUser).toBe(false);
    expect(outProbe.sawVisibleSkeleton).toBe(false);
    expect(outProbe.sawVisibleLogin).toBe(true);
    expect(outProbe.headerShiftCount).toBe(0);
    const outCenterX = (await page.locator('nav[aria-label="Main navigation"]').boundingBox())?.x;
    const outLoginBox = await page.locator('#common-nav-login-btn').boundingBox();
    const outSearchBox = await page.locator('#nav-search-btn').boundingBox();
    expect(outLoginBox && outSearchBox).toBeTruthy();

    // Center nav stays at the EXACT same X, and right edge stays aligned while Search sits 12px from auth control
    expect(outCenterX).toBe(inCenterX);
    expect(Math.abs((outLoginBox!.x + outLoginBox!.width) - (inUserBox!.x + inUserBox!.width))).toBeLessThanOrEqual(1);
    expect(Math.abs(outLoginBox!.x - (outSearchBox!.x + outSearchBox!.width) - 12)).toBeLessThanOrEqual(1);
  });

  test('4. Stale hint with expired/invalid 401 token clears hint cleanly without breaking or re-flashing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.route('**/api/me', async (route) => {
      await new Promise((r) => setTimeout(r, 120));
      await route.fulfill({ status: 401, body: '' });
    });

    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('bugsnip_auth_hint', JSON.stringify({ name: 'StaleUser', initial: 'S' }));
    });

    await installFrameAndClsProbe(page);
    await page.goto('/news');

    // Immediately resolves via hint first, then corrects once to Log in cleanly when /api/me 401 finishes
    await expect(page.locator('#common-nav-login-btn')).toBeVisible();
    await expect(page.locator('#common-nav-user-btn')).not.toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('bugsnip_auth_hint'))).toBeNull();
    expect(await page.evaluate(() => document.documentElement.dataset.auth)).toBe('out');

    // Next navigation shows Log in on frame 1 cleanly
    await page.goto('/pricing');
    const nextProbe = await readProbe(page);
    expect(nextProbe.sawVisibleUser).toBe(false);
    expect(nextProbe.sawVisibleLogin).toBe(true);
  });

  test('5. Logout clears hint immediately; Google & GitHub OAuth use pending loading state instead of Log in flash', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    let authed = false;

    await page.route('**/api/me', async (route) => {
      await new Promise((r) => setTimeout(r, 180));
      if (authed) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_USER),
        });
      } else {
        await route.fulfill({ status: 401, body: '' });
      }
    });

    await page.route('**/api/auth/logout', async (route) => {
      authed = false;
      await route.fulfill({ status: 204, body: '' });
    });

    await page.route('**/oauth2/authorization/*', async (route) => {
      authed = true;
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><html><head><script>window.location.replace("http://localhost:4321/problems");</script></head><body></body></html>',
      });
    });

    await installFrameAndClsProbe(page);

    // 1. Google OAuth flow: click sets sessionStorage pending flag, redirect lands back at /problems with skeleton (never Log in), then resolves user
    await page.goto('/login');
    await page.locator('#oauth-btn-google').click();
    await page.waitForURL(/\/problems/);
    await expect(page.locator('#navbar-user')).toBeVisible();
    await expect(page.locator('#navbar-user-name')).toHaveText('Sahil Dev');

    const googleProbe = await readProbe(page);
    expect(googleProbe.sawVisibleLogin, `Log in flashed after Google OAuth: ${JSON.stringify(googleProbe.events)}`).toBe(false);
    expect(googleProbe.sawVisibleSkeleton, `Skeleton missing during pending Google OAuth: ${JSON.stringify(googleProbe.events)}`).toBe(true);
    expect(await page.evaluate(() => sessionStorage.getItem('bugsnip_oauth_pending'))).toBeNull();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bugsnip_auth_hint') || '{}'))).toEqual({
      name: 'Sahil Dev',
      initial: 'S',
    });

    // Reset session & simulate GitHub OAuth flow cleanly
    authed = false;
    await page.evaluate(() => {
      localStorage.removeItem('bugsnip_auth_hint');
      sessionStorage.removeItem('bugsnip_oauth_pending');
    });
    await page.goto('/login');
    await page.locator('#oauth-btn-github').click();
    await page.waitForURL(/\/problems/);
    await expect(page.locator('#navbar-user')).toBeVisible();
    await expect(page.locator('#navbar-user-name')).toHaveText('Sahil Dev');

    const githubProbe = await readProbe(page);
    expect(githubProbe.sawVisibleLogin, `Log in flashed after GitHub OAuth: ${JSON.stringify(githubProbe.events)}`).toBe(false);
    expect(githubProbe.sawVisibleSkeleton, `Skeleton missing during pending GitHub OAuth: ${JSON.stringify(githubProbe.events)}`).toBe(true);
    expect(await page.evaluate(() => sessionStorage.getItem('bugsnip_oauth_pending'))).toBeNull();

    // Logout on /problems clears hint and navigates to /login, then homepage shows Log in on frame 1
    await page.locator('#navbar-logout-btn').click();
    await page.waitForURL(/\/login/);
    expect(await page.evaluate(() => localStorage.getItem('bugsnip_auth_hint'))).toBeNull();

    await page.goto('/');
    const afterLogoutProbe = await readProbe(page);
    expect(afterLogoutProbe.sawVisibleUser).toBe(false);
    expect(afterLogoutProbe.sawVisibleLogin).toBe(true);
  });

  test('6. Mobile drawer three-state auth & CPU throttling (4x slowdown, delayed network): zero flash', async ({
    page,
  }) => {
    const client = await page.context().newCDPSession(page);
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/api/me', async (route) => {
      await new Promise((r) => setTimeout(r, 350));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      });
    });

    await page.goto('/');
    await expect(page.locator('#common-nav-user-name')).toHaveText('Sahil Dev');

    await installFrameAndClsProbe(page);
    await page.goto('/dev');

    // Open mobile drawer immediately while /api/me is still in-flight under 4x CPU throttle
    await page.locator('#mobile-menu-btn').click();
    await expect(page.locator('#mobile-nav-login-btn')).not.toBeVisible();
    await expect(page.locator('#mobile-nav-user-card')).toBeVisible();
    await expect(page.locator('#mobile-nav-user-name')).toHaveText('Sahil Dev');

    const probe = await readProbe(page);
    expect(probe.sawVisibleLogin).toBe(false);

    await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  });

  test('7. Disabled JavaScript shows sensible placeholder state without crashing', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/');
    await expect(page.locator('#common-site-navbar')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-auth', 'loading');
    await expect(page.locator('#common-nav-auth-skeleton')).toBeVisible();
    await expect(page.locator('#common-nav-login-btn')).not.toBeVisible();
    await expect(page.locator('#common-nav-user-btn')).not.toBeVisible();

    await page.goto('/problems');
    await expect(page.locator('#bugsnip-navbar')).toBeVisible();
    await expect(page.locator('#navbar-skeleton')).toBeVisible();

    await context.close();
  });

  test('8. Protected SSR route (/submissions) still redirects to /login when unauthenticated', async ({
    page,
  }) => {
    await page.goto('/submissions');
    await expect(page).toHaveURL(/\/login\?next=%2Fsubmissions/);
  });
});

