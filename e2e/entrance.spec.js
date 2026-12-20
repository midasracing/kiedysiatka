import { test, expect } from '@playwright/test';
import { pauseClockAt } from './helpers/clock.js';

test('the opening logo lands on the real header without changing its shape', async ({ page }) => {
  const now = new Date('2026-11-04T12:00:00Z');
  await pauseClockAt(page, now);
  await page.goto('/');
  const intro = page.locator('.vh-startup-intro');
  await expect(intro).toBeVisible();
  await expect(intro.locator('.vh-startup-rule')).toHaveCount(0);
  await page.clock.resume();
  await expect.poll(() => page.evaluate(() => {
    const opening = document.querySelector('.vh-startup-copy');
    const header = document.querySelector('.vh-brand-signature img');
    if (!opening || !header) return 1000;
    const a = opening.getBoundingClientRect(), b = header.getBoundingClientRect();
    return Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top), Math.abs(a.width - b.width), Math.abs(a.height - b.height));
  }), { timeout: 4000, intervals: [50, 50, 100] }).toBeLessThan(1);
  await expect(intro).toHaveCount(0);
  await expect(page.locator('.vh-brand-signature')).toHaveCSS('opacity', '1');
});

test('home entrance uses the original logo, has no skip button and never replays on tab changes', async ({ page }) => {
  const now = new Date('2026-11-04T12:00:00Z');
  await pauseClockAt(page, now);
  await page.goto('/');
  const intro = page.locator('.vh-startup-intro');
  await expect(intro).toBeVisible();
  await expect(intro.locator('img')).toHaveAttribute('src', /kiedy-siatka-logo\.svg\?v=5$/);
  await expect(intro.locator('img')).toHaveAttribute('alt', '');
  await expect(intro).not.toContainText('WCHODZIMY DO GRY');
  await expect(intro.locator('.vh-startup-rule')).toHaveCount(0);
  await expect(intro.getByRole('button')).toHaveCount(0);
  await page.clock.fastForward(3100);
  await expect(intro).toHaveCount(0);
  await expect(page.locator('.vh-brand-signature')).toHaveCSS('opacity', '1');
  const nav = page.getByRole('navigation', { name: 'Główna nawigacja' });
  await nav.getByRole('button', { name: 'Kalendarz', exact: true }).evaluate(button => button.click());
  await expect(page.locator('#main-content')).toHaveAttribute('data-page', 'matches');
  await nav.getByRole('button', { name: 'Główna', exact: true }).evaluate(button => button.click());
  await expect(page.locator('#main-content')).toHaveAttribute('data-page', 'home');
  await expect(intro).toHaveCount(0);
});

test('entrance finishes on schedule without loading the Rive renderer', async ({ page }) => {
  const now = new Date('2026-11-04T12:00:00Z');
  await pauseClockAt(page, now);
  const rendererRequests = [];
  page.on('request', request => {
    if (/\.wasm(?:[?#]|$)|motionRuntime|motion\/entrance\.riv/.test(request.url())) rendererRequests.push(request.url());
  });
  await page.goto('/');
  await expect(page.locator('.vh-startup-intro')).toHaveCount(1);
  await expect(page.locator('.vh-startup-planes rect')).toHaveCount(2);
  await page.clock.fastForward(1900);
  await expect(page.locator('.vh-startup-intro')).toHaveCount(1);
  expect(rendererRequests).toEqual([]);
  const layoutOverrides = await page.locator('.vh-startup-copy').evaluate(element =>
    [element.style.left, element.style.top, element.style.width]);
  expect(layoutOverrides).toEqual(['', '', '']);
  await page.clock.fastForward(1200);
  await expect(page.locator('.vh-startup-intro')).toHaveCount(0);
  await expect(page.locator('.vh-brand-signature')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('heading', { name: /^(Dzisiaj|Najbliższe mecze)$/ })).toBeVisible();
  expect(await page.locator('.vh-floating-head').evaluate(element => element.getAnimations().length)).toBe(0);
});

test('reduced motion bypasses the entrance and direct links retain their destination', async ({ page }) => {
  const now = new Date('2026-11-04T12:00:00Z');
  await pauseClockAt(page, now);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.vh-startup-intro')).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Kiedy Siatka?' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#matches');
  await page.reload();
  await expect(page.locator('.vh-startup-intro')).toHaveCount(1);
  await page.clock.fastForward(3100);
  await expect(page.locator('.vh-startup-intro')).toHaveCount(0);
  await expect(page).toHaveURL(/#matches$/);
  await expect(page.locator('.vh-calendar-month')).toBeVisible();
});

test('completed startup entrance does not replay on reload in the same session', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.vh-startup-intro')).toHaveCount(0, { timeout: 5000 });
  await page.reload();
  await expect(page.locator('.vh-startup-intro')).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Kiedy Siatka?' })).toBeVisible();
});
