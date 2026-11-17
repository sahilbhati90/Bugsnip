import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';

function generateValidToken(): string {
  const secret = Buffer.from('404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970', 'base64');
  const base64url = (buf: Buffer) =>
    buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: '1',
    email: 'test1@gmail.com',
    name: 'Sahil Bhatia',
    iat: now,
    exp: now + 7 * 86400,
  };
  const headerEncoded = base64url(Buffer.from(JSON.stringify(header)));
  const payloadEncoded = base64url(Buffer.from(JSON.stringify(payload)));
  const data = `${headerEncoded}.${payloadEncoded}`;
  const sig = crypto.createHmac('sha256', secret).update(data).digest();
  return `${data}.${base64url(sig)}`;
}

test.describe('Lesson Player v2 Suite', () => {
  test.beforeEach(async ({ context, page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const token = generateValidToken();
    await context.addCookies([
      {
        name: 'bugsnip_token',
        value: token,
        domain: 'localhost',
        path: '/',
      },
    ]);
    await context.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('1. Chapter 01 loads end to end with Section X of N, visuals, open question self-check, takeaway, doubts, and skip control', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/introduction');

    // Header check
    const header = page.locator('[data-testid="lesson-header"]');
    await expect(header).toBeVisible();
    await expect(header).toContainText('Section 1 of 9');
    await expect(header).toContainText('Introduction to Java');

    // Skip control: click skip on first beat if typing
    const skipBtn = page.locator('button[aria-label="Skip typing animation"]').first();
    if (await skipBtn.isVisible({ timeout: 2000 })) {
      await skipBtn.click();
    }

    // Visuals rendered
    await expect(page.locator('[aria-label="Step-by-step process"]')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[aria-label="Flow diagram programming-process"]')).toBeVisible({ timeout: 15000 });

    // Open question flow
    const openQuestionPrompt = page.locator('main p').filter({ hasText: 'What instructions would you give the computer' }).or(page.locator('main p').filter({ hasText: 'You want a computer to calculate the total price' })).first();
    await expect(openQuestionPrompt).toBeVisible({ timeout: 15000 });
    const input = page.locator('input[aria-label="Open question answer input"]');
    await expect(input).toBeVisible();
    await input.fill('Store ₹500 and ₹300, add them to get ₹800, and display it');
    await page.locator('button[aria-label="Submit answer"]').click();

    // Self-check rubric checklist appears
    await expect(page.locator('[aria-label="Answer evaluation checklist"]')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('main div[aria-label="Answer evaluation checklist"]').getByText('A complete answer covers:')).toBeVisible();
    await expect(page.locator('main div[aria-label="Answer evaluation checklist"]').getByText('store or note both prices')).toBeVisible();

    // Sequential hints check
    const hintBtn = page.locator('main button:has-text("Not quite, show a hint")');
    if (await hintBtn.isVisible()) {
      await hintBtn.click();
      await expect(page.locator('main').getByText('Hint 1')).toBeVisible();
    }

    // Click "I covered it"
    await page.locator('main button:has-text("I covered it")').click();

    // Follow-up message appears
    await expect(
      page.locator('main').getByText('Good. If a third product costs ₹200').or(page.locator('main span:has-text("Think about it")')).first()
    ).toBeVisible({ timeout: 8000 });

    // Key takeaway card appears
    await expect(
      page.locator('main').getByText('The big idea: programming').or(page.locator('main span:has-text("Key takeaway")')).first()
    ).toBeVisible({ timeout: 12000 });

    // Doubt gate appears
    const nextSecBtn = page.locator('main button:has-text("No doubt, next section")');
    await expect(nextSecBtn).toBeVisible({ timeout: 12000 });

    // Predefined doubt click
    const doubtChip = page.locator('main button:has-text("Why can’t I just tell the computer what to do in English?")');
    await expect(doubtChip).toBeVisible();
    await doubtChip.click();

    // Verify student doubt and tutor answer appear
    await expect(page.locator('main').getByText('English is ambiguous').first()).toBeVisible({ timeout: 8000 });

    // Free-form doubt submit
    const freeInput = page.locator('input[aria-label="Student doubt input"]');
    await freeInput.fill('Can I write Java on my phone?');
    await page.locator('button[aria-label="Send doubt"]').click();

    await expect(
      page.locator('main').getByText('Free-form doubts will be answered by the AI tutor in a later version.').first()
    ).toBeVisible({ timeout: 8000 });

    // Click "No doubt, next section" to advance to Section 2
    await page.locator('main button:has-text("No doubt, next section")').click();
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 2 of 9');
  });

  test('2. MCQ question handles wrong path, retry, "Show the answer" after 2 misses, and correct path', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/introduction?section=what-is-java');
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 2 of 9');

    // Wait for MCQ question heading inside main feed
    const mcqHeading = page.locator('main h3:has-text("Which statement best describes Java?")');
    await expect(mcqHeading).toBeVisible({ timeout: 8000 });

    // Wrong attempt 1
    const wrongOpt1 = page.locator('main button:has-text("Java is an operating system.")');
    await wrongOpt1.click();
    await expect(page.locator('main').getByText('An operating system runs your computer.')).toBeVisible();

    // Wrong attempt 2
    const wrongOpt2 = page.locator('main button:has-text("Java is a hardware component.")');
    await wrongOpt2.click();
    await expect(page.locator('main').getByText('Java is software, a language and its runtime, not hardware.')).toBeVisible();

    // After 2 wrong attempts: "Show the answer" button should appear
    const showAnswerBtn = page.locator('button:has-text("Show the answer")');
    await expect(showAnswerBtn).toBeVisible();

    // Correct option button
    const correctOpt = page.locator('main button:has-text("Java is a high-level, general-purpose programming language.")');
    await expect(correctOpt).toBeVisible();
    await correctOpt.click();
    await expect(page.locator('main').getByText('Right. It is used to build many kinds of software.')).toBeVisible();
  });

  test('3. Sidebar navigation, section deep links, and invalid fallback', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // Deep link to section 4
    await page.goto('/dashboard/courses/java/introduction?section=jdk-jre-jvm');
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 4 of 9');
    await expect(page.locator('text=Architecture: JDK ➔ JRE ➔ JVM')).toBeVisible({ timeout: 8000 });

    // Deep link with invalid section ID should fall back to section 1
    await page.goto('/dashboard/courses/java/introduction?section=invalid-slug-1234');
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 1 of 9');
    await expect(page).toHaveURL(/section=what-is-programming/);

    // Sidebar clicking
    const sec5Btn = page.locator('button[title="How does Java code execute?"]').first();
    await sec5Btn.click();
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 5 of 9');
    await expect(page).toHaveURL(/section=java-execution/);
  });

  test('4. Final Assessment flow with scoring, bands, missed review, and revision links', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // Open assessment directly via URL deep link
    await page.goto('/dashboard/courses/java/introduction?section=assessment');
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Final assessment');
    await expect(page.locator('text=Question 1 of 10')).toBeVisible({ timeout: 8000 });

    // Answer Q1 correctly (James Gosling)
    await page.locator('div[role="radiogroup"]').locator('button:has-text("James Gosling")').click();
    await page.locator('button:has-text("Next question")').click();

    // Answer Q2 correctly (Write Once Run Anywhere)
    await expect(page.locator('text=Question 2 of 10')).toBeVisible();
    await page.locator('div[role="radiogroup"]').locator('button:has-text("Write Once Run Anywhere")').click();
    await page.locator('button:has-text("Next question")').click();

    // Answer Q3 deliberately wrong (select JVM instead of JDK)
    await expect(page.locator('text=Question 3 of 10')).toBeVisible();
    await page.locator('div[role="radiogroup"]').locator('button:has-text("JVM")').click();
    await page.locator('button:has-text("Next question")').click();

    // Q4 to Q10: click first option on each
    for (let i = 4; i <= 10; i++) {
      await expect(page.locator(`text=Question ${i} of 10`)).toBeVisible();
      const firstOpt = page.locator('div[role="radiogroup"] button').first();
      await firstOpt.click();
      const nextBtn = page.locator('button:has-text("Next question"), button:has-text("View assessment results")');
      await nextBtn.click();
    }

    // Results screen verification
    await expect(page.locator('text=Final assessment Results')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('text=Revise these sections')).toBeVisible();
    await expect(page.locator('text=Missed Questions')).toBeVisible();

    // Check Retake assessment button
    const retakeBtn = page.locator('button:has-text("Retake assessment")');
    await expect(retakeBtn).toBeVisible();
    await retakeBtn.click();
    await expect(page.locator('text=Question 1 of 10')).toBeVisible();
  });

  test('5. Migrated Chapter 02 (Variables and datatypes) loads properly with assign, reject, and boxes visuals', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/variables-and-datatypes');

    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 1 of 3');
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Variables and datatypes');

    // Visual: assign should render
    await expect(page.locator('[aria-label="Replay assignment animation"]')).toBeVisible({ timeout: 8000 });

    // Navigate to Section 2 (Datatypes)
    const sec2Btn = page.locator('button[title="Datatypes"]').first();
    await sec2Btn.click();
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 2 of 3');
    await expect(page.locator('[aria-label="Informational table"]')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('text=memory slots:')).toBeVisible({ timeout: 8000 });

    // Navigate to Section 3 (Type mismatch rejection)
    const sec3Btn = page.locator('button[title="When the type does not fit"]').first();
    await sec3Btn.click();
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 3 of 3');
    await expect(page.locator('[aria-label="Replay type mismatch rejection animation"]')).toBeVisible({ timeout: 8000 });
  });

  test('6. Unregistered topic shows "This lesson is being written" empty state placeholder', async ({
    page,
  }) => {
    await page.goto('/dashboard/courses/java/conditional-statements');
    await expect(page.locator('text=This lesson is being written')).toBeVisible();
    await expect(page.locator('text=Explanations, visuals and guided practice will appear here.')).toBeVisible();
  });

  test('7. Mobile drawer responsive check', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/dashboard/courses/java/introduction');
    await expect(page.locator('[data-testid="lesson-header"]')).toBeVisible();

    // Hamburger button should be visible
    const hamburgerBtn = page.locator('button[aria-label="Open navigation menu"]');
    await expect(hamburgerBtn).toBeVisible();
    await page.waitForTimeout(500);
    await hamburgerBtn.click();

    // Drawer opens
    await expect(page.locator('[aria-label="Sections Menu"]')).toBeVisible();
    await expect(page.locator('[aria-label="Close sections menu"]')).toBeVisible();

    // Click section inside drawer
    await page.locator('[aria-label="Sections Menu"] button[title="What is Java?"]').click();
    await expect(page.locator('[data-testid="lesson-header"]')).toContainText('Section 2 of 9');
  });

  test('8. Prefers-reduced-motion skips typewriter delay immediately', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/courses/java/introduction');

    // Beat should appear immediately with no long typing wait
    await expect(
      page.locator('main p').filter({ hasText: 'Let’s start with something' }).or(page.locator('main p').filter({ hasText: 'Imagine you are standing' })).first()
    ).toBeVisible({ timeout: 8000 });
  });
});
