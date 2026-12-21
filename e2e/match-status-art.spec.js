import { test, expect } from '@playwright/test';
import { pauseClockAt } from './helpers/clock.js';

test('match statuses use red vector lettering with accessible labels', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pauseClockAt(page, new Date('2026-12-21T11:00:00Z'));
  const match = { id: 'status-demo', home: 'ZAKSA', away: 'Skra', date: '21.12.2026', time: '17:30', status: 'scheduled' };
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [], matches: [match] } : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#home');
  const status = page.locator('[data-route="home"] .vh-match-status');
  await expect(status).toHaveAttribute('data-status', 'scheduled');
  await expect(status).toContainText('Zaplanowany');
  await expect(status.locator('img')).toBeVisible();
  await expect.poll(() => status.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' }).click();
  await expect(page.locator('#match-content .vh-match-status')).toContainText('Zaplanowany');
});
