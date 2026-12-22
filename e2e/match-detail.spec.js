import { test, expect } from '@playwright/test';
import { pauseClockAt } from './helpers/clock.js';

test('home card opens a court page, supports back and a direct match URL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pauseClockAt(page, new Date('2026-12-21T11:00:00Z'));
  const scheduled = { id: 'court-one', date: '21.12.2026', home: 'ZAKSA', away: 'Skra', status: 'scheduled', time: '17:30', round: 13, phase: 'Zasadnicza' };
  const final = { id: 'court-two', date: '21.12.2026', home: 'Resovia', away: 'Trefl', status: 'finished', time: '12:00', home_sets: 3, away_sets: 1, set_scores: ['25:20','25:22','21:25','25:19'] };
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [], matches: [scheduled, final] } : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#home');
  await page.getByRole('button', { name: 'Otwórz mecz: ZAKSA – Skra' }).click();
  const detail = page.getByRole('main', { name: 'Strona meczu' });
  await expect(detail).toBeVisible();
  const arena = detail.locator('img.vh-match-detail__court');
  await expect(arena).toBeVisible();
  await expect(arena).toHaveAttribute('alt', '');
  await arena.evaluate(img => img.decode());
  expect(await arena.evaluate(img => img.naturalWidth / img.naturalHeight)).toBeCloseTo(2172 / 580);
  await expect(detail.getByRole('heading', { name: '17:30' })).toBeVisible();
  const information = detail.getByRole('heading', { name: 'Informacje o meczu', exact: true });
  await expect(information).toBeVisible();
  await expect(information.locator('span').first()).toHaveCSS('font-style', 'italic');
  await expect(information.locator('span').last()).toHaveCSS('color', 'rgb(252, 0, 1)');
  await expect(information.locator('span').first()).toHaveCSS('font-family', /Bodoni Moda/);
  await expect(information.locator('span').last()).toHaveCSS('font-family', /Helvetica Neue/);
  await expect(information.locator('span').last()).toHaveCSS('font-weight', '700');
  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const [heading, first, last] = await information.evaluate(node =>
      [node, ...node.querySelectorAll('span')].map(element => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return { left, right, top, bottom };
      }));
    expect(last.left).toBeGreaterThanOrEqual(first.right);
    expect(last.top).toBeLessThan(first.bottom);
    expect(last.right).toBeLessThanOrEqual(heading.right + 1);
    expect(first.left).toBeGreaterThanOrEqual(heading.left - 1);
    expect(Math.abs((first.left + last.right) / 2 - (heading.left + heading.right) / 2)).toBeLessThan(1.5);
    expect(Math.abs((first.left + last.right) / 2 - width / 2)).toBeLessThan(2);
  }
  await expect(detail.locator('.vh-match-detail__score')).toHaveCount(0);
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

test('portrait scoreboard and clubs stay aligned over a full-width court', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const match = {
    id: 'hero', date: '21.12.2026', status: 'live', current_points: '18:16',
    home: 'ZAKSA Kędzierzyn-Koźle', away: 'PGE GiEK SKRA Bełchatów', home_sets: 2, away_sets: 1
  };
  await page.route('**/data/*.json', route => route.fulfill({ json: route.request().url().includes('/tauron.json')
    ? { teams: [{ id: '21', name: match.home }, { id: '61', name: match.away }], matches: [match] }
    : { teams: [], matches: [], groups: [] } }));
  await page.goto('/#match/' + encodeURIComponent(JSON.stringify(['men', '', match.id])));
  const hero = page.locator('.vh-match-detail__hero');
  await expect(hero.getByRole('heading', { name: 'Wynik w setach: 2 do 1' })).toBeVisible();
  await expect(hero.getByText('18:16')).toBeVisible();
  await expect(hero.locator('.vh-match-detail__score-home [data-won="true"]')).toHaveCount(2);
  await expect(hero.locator('.vh-match-detail__score-away [data-won="true"]')).toHaveCount(1);
  await expect(hero.locator('.vh-team-logo img')).toHaveCount(2);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 390, 393, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const [home, score, away, court] = await hero.evaluate(section =>
      [...section.querySelectorAll('.vh-team-logo, h1, .vh-match-detail__court')].map(node => {
        const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
        return { left, right, top, bottom, width, height, center: (left + right) / 2 };
      }));
    expect(court.width).toBeGreaterThanOrEqual(width * .96);
    expect(court.height).toBeCloseTo(court.width * 580 / 2172, 0);
    expect(Math.abs(court.center - width / 2)).toBeLessThan(2);
    expect(Math.abs(score.center - width / 2)).toBeLessThan(2);
    expect(home.right).toBeLessThan(score.left);
    expect(away.left).toBeGreaterThan(score.right);
    expect(score.bottom).toBeLessThan(court.top);
    const [left, points, right] = await hero.locator('.vh-match-detail__score > span, .vh-match-detail__board strong').evaluateAll(nodes => {
      const [home, away, current] = nodes.map(node => node.getBoundingClientRect());
      return [home.right, { left: current.left, right: current.right }, away.left];
    });
    expect(left).toBeLessThan(points.left);
    expect(points.right).toBeLessThan(right);
    expect(Math.abs(home.center - width * .19)).toBeLessThan(2);
    expect(Math.abs(away.center - width * .81)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
