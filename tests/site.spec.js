const { test, expect } = require('@playwright/test');

const GET_APP = 'https://github.com/kanhadewangan/Finora/releases';

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && page.errors.push(`${r.status()} ${r.url()}`));
});

test('loads with no script errors or missing files', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await expect(page).toHaveTitle(/Finora/);
  await expect(page.locator('h1')).toHaveText('Automatic expense tracker for India');
  expect(page.errors).toEqual([]);
});

test('hero has the radial gradient', async ({ page }) => {
  await page.goto('/index.html');
  const bg = await page.locator('.hero--centred').evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toContain('radial-gradient');
});

test('every screenshot and logo loads', async ({ page }) => {
  await page.goto('/index.html');
  const imgs = page.locator('main img, header img');
  for (let i = 0; i < (await imgs.count()); i++) {
    const img = imgs.nth(i);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0), { message: await img.getAttribute('src') }).toBe(true);
  }
});

test('every in-page link lands on a section', async ({ page }) => {
  await page.goto('/index.html');
  const hrefs = await page.$$eval('a[href^="#"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  for (const h of hrefs) expect(await page.locator(h).count(), h).toBe(1);
});

test('the main action goes to the GitHub builds everywhere', async ({ page }) => {
  await page.goto('/index.html');
  const links = page.locator('a', { hasText: 'Get the Android app' });
  expect(await links.count()).toBe(4); // nav, hero, close, phone action bar
  for (const l of await links.all()) await expect(l).toHaveAttribute('href', GET_APP);
});

test('nothing scrolls sideways', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html');
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(over, `width ${width}`).toBeLessThanOrEqual(0);
  }
});

test('privacy page opens from the footer', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('footer').getByRole('link', { name: 'Policy' }).click();
  await expect(page.locator('h1')).toHaveText('Privacy policy');
  expect(page.errors).toEqual([]);
});

test('FAQ answers are open', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('#faq h3').first()).toBeVisible();
  await expect(page.locator('#faq .faq__item p').first()).toBeVisible();
});

test.describe('phone only', () => {
  test.skip(({ isMobile }) => !isMobile);

  test('menu opens and takes you to a section', async ({ page }) => {
    await page.goto('/index.html');
    const toggle = page.getByRole('button', { name: 'Menu' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.locator('.nav__links').getByRole('link', { name: 'Questions' }).click();
    await expect(page.locator('#faq h2')).toBeInViewport();
  });

  test('action bar appears after the hero button scrolls away', async ({ page }) => {
    await page.goto('/index.html');
    const bar = page.locator('nav.actionbar');
    await expect(bar).toHaveAttribute('data-bar', 'hidden');
    await page.locator('#outlook').scrollIntoViewIfNeeded();
    await expect(bar).toHaveAttribute('data-bar', 'shown');
  });
});

test('full-page screenshot', async ({ page }, info) => {
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await page.screenshot({ path: `shots/playwright-${info.project.name}.png`, fullPage: true });
});

test('script-drawn visuals render (diagram, fragments)', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('#apps').scrollIntoViewIfNeeded();
  await expect(page.locator('#apps .dg-node')).toHaveCount(8);
  await expect(page.locator('#features .ui-toggles')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('night hero, Penny, the budget slider and the alert demo work', async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await expect(page.locator('.hero__window')).toHaveAttribute('data-fx', 'aurora-curtains');
  await expect(page.locator('[data-penny] svg')).toHaveCount(4); // Home card, budget, demo, footer
  // the demo runs the app's parser: a Zepto order is logged, money received is not
  const out = page.locator('#try-result');
  await page.locator('#try').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Zepto order' }).click();
  await expect(out).toContainText('Zepto');
  await expect(out).toContainText('₹212');
  await expect(out.locator('[data-try="meta"]')).toBeHidden(); // an app's own alert carries no payment method
  await page.getByRole('button', { name: 'Money received' }).click();
  await expect(out).toContainText('Not logged');
  // the budget slider: past the ₹3,000 limit the line and the bar turn to "over"
  await page.locator('#budget-spent').evaluate((e) => { e.value = 3300; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await expect(page.locator('[data-budget-line]')).toHaveText('₹300 over today’s limit.');
  await expect(page.locator('[data-budget-bar]')).toHaveAttribute('data-mood', 'over');
  expect(page.errors).toEqual([]);
});
