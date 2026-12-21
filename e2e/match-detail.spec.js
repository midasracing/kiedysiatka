import { test, expect } from '@playwright/test';
import { pauseClockAt } from './helpers/clock.js';

test('home card opens a court page, supports back and a direct match URL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pauseClockAt(page, new Date('2026-12-21T11:00:00Z'));
  const scheduled = { id: 'court-one', date: '21.12.2026', home: 'ZAKSA', away: 'Skra', status: 'scheduled', time: '17:30' };
  const final = { id: 'court-two', date: '21.12.2026', home: 'Resovia', away: 'Trefl', status: 'finished', time: '12:00', home_sets: 3, away_sets: 1, set_scores: ['25:20','25:22','21:25','25:19'] };
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [], matches: [scheduled, final] } : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#home');
  await page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' }).click();
  const detail = page.getByRole('main', { name: 'Strona meczu' });
  await expect(detail).toBeVisible();
  await expect(detail.locator('.vh-court-drawing')).toBeVisible();
  await expect(detail.locator('.vh-court-drawing')).toHaveAttribute('viewBox', '0 16 400 174');
  await expect(detail.locator('[data-court-line="attack"]')).toHaveCount(1);
  await expect(detail.locator('[data-court-line="centre"]')).toHaveCount(1);
  await expect(detail.getByRole('heading', { name: '17:30' })).toBeVisible();
  await expect(detail.locator('.vh-match-detail__floor-score')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Główna nawigacja' })).toHaveCount(0);
  await detail.getByRole('button', { name: 'Wróć do meczów' }).click();
  await expect(page.getByRole('button', { name: 'Otwórz mecz: Resovia – Trefl' })).toBeVisible();
  await page.getByRole('button', { name: 'Otwórz mecz: Resovia – Trefl' }).click();
  await expect(detail.locator('.vh-match-detail__score-home')).toHaveText('3');
  await expect(detail.locator('.vh-match-detail__score-away')).toHaveText('1');
  await expect(detail.locator('.vh-match-detail__sets strong')).toHaveCount(4);
  const url = page.url();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(detail.locator('.vh-match-detail__score-home')).toHaveText('3');
  await detail.getByRole('button', { name: 'Wróć do meczów' }).click();
  await expect(page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' })).toBeVisible();
});

test('court entrance is short, directional, and disabled for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => sessionStorage.setItem('vh-intro-seen', '1'));
  const scheduled = { id: 'animated-court', date: '21.12.2026', home: 'ZAKSA', away: 'Skra', status: 'scheduled', time: '17:30' };
  await pauseClockAt(page, new Date('2026-12-21T11:00:00Z'));
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [], matches: [scheduled] } : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#home');
  await page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' }).click();
  const detail = page.getByRole('main', { name: 'Strona meczu' });
  await expect(detail.locator('.vh-match-detail__court')).toHaveCSS('animation-name', 'vh-court-arrive');
  await expect(detail.locator('.vh-match-detail__team').first()).toHaveCSS('animation-name', 'vh-court-home-arrive');
  await expect(detail.locator('.vh-match-detail__team').last()).toHaveCSS('animation-name', 'vh-court-away-arrive');
  await expect(detail.locator('.vh-match-detail__kickoff')).toHaveCSS('animation-name', 'vh-court-score-arrive');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(detail.locator('.vh-match-detail__court')).toHaveCSS('animation-name', 'none');
  await expect(detail.locator('.vh-match-detail__team').first()).toHaveCSS('opacity', '1');
  await detail.getByRole('button', { name: 'Wróć do meczów' }).click();
  await expect(page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' })).toBeVisible();
});
